// Where uploaded photos and GPX files live.
// - Vercel Blob when BLOB_READ_WRITE_TOKEN is set (production): the browser uploads
//   straight to Blob with a short-lived client token, so files never pass through a
//   serverless function and its 4.5 MB body limit.
// - public/uploads on disk otherwise, for `npm run dev` only. Next serves files added
//   to public/ at runtime in dev, but not after `next build`.
// Every file goes under posts/<userId>/, which is how ownership is checked later.
import { randomBytes } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, head } from "@vercel/blob";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import { badInput, ServiceError } from "@/lib/errors";
import { mb, UPLOAD_RULES, type UploadKind, type UploadTicket } from "@/lib/uploads";

type Driver = "vercel-blob" | "local";

const LOCAL_ROOT = path.join(process.cwd(), "public", "uploads");
const BLOB_HOST = /^[a-z0-9]+\.public\.blob\.vercel-storage\.com$/i;
const KEY = /^posts\/([\w-]+)\/([a-z0-9]{24})\.(jpg|png|webp|gpx)$/;

function driver(): Driver {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "vercel-blob";
  if (process.env.NODE_ENV !== "production") return "local";
  throw new ServiceError("storage_missing", "Chưa cấu hình nơi lưu file (BLOB_READ_WRITE_TOKEN).", 503);
}

const kindOfExt = (ext: string): UploadKind => (ext === "gpx" ? "gpx" : "photo");

/** Validates an upload request and returns how the browser should send the file. */
export async function createUpload(userId: string, kind: UploadKind, contentType: string, size: number): Promise<UploadTicket> {
  const rules = UPLOAD_RULES[kind];
  const ext = rules.types[contentType];
  if (!ext) throw badInput(kind === "photo" ? "Chỉ nhận ảnh JPEG, PNG hoặc WebP." : "Chỉ nhận file .gpx.");
  if (!Number.isFinite(size) || size <= 0) throw badInput("File rỗng.");
  if (size > rules.maxBytes) throw badInput(`File lớn quá ${mb(rules.maxBytes)}.`);

  const pathname = `posts/${userId}/${randomBytes(12).toString("hex")}.${ext}`;
  if (driver() === "vercel-blob") {
    const token = await generateClientTokenFromReadWriteToken({
      pathname,
      allowedContentTypes: [contentType],
      maximumSizeInBytes: rules.maxBytes,
      validUntil: Date.now() + 10 * 60_000,
      addRandomSuffix: false,
    });
    return { driver: "vercel-blob", pathname, token, contentType };
  }
  return {
    driver: "local",
    pathname,
    uploadUrl: `/api/uploads/local?key=${encodeURIComponent(pathname)}`,
    url: `/uploads/${pathname}`,
    contentType,
  };
}

/** Dev-only: store a file the browser PUT to /api/uploads/local. */
export async function writeLocalUpload(userId: string, key: string, contentType: string, body: ArrayBuffer) {
  if (driver() !== "local") throw new ServiceError("not_found", "Không tìm thấy.", 404);
  const m = KEY.exec(key);
  if (!m || m[1] !== userId) throw badInput("Đường dẫn upload không hợp lệ.");
  const rules = UPLOAD_RULES[kindOfExt(m[3])];
  if (rules.types[contentType] !== m[3]) throw badInput("Loại file không khớp.");
  if (body.byteLength === 0 || body.byteLength > rules.maxBytes) throw badInput(`File lớn quá ${mb(rules.maxBytes)}.`);
  const file = path.join(LOCAL_ROOT, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(body), { flag: "wx" }); // never overwrite
}

/** Where a stored file lives, after checking it belongs to this user and is of this kind. */
type Located = { driver: Driver; url: string; key: string };

function locate(userId: string, url: unknown, kind: UploadKind): Located {
  if (typeof url !== "string") throw badInput("Thiếu file đã tải lên.");
  let key: string | null = null;
  let where: Driver | null = null;
  if (url.startsWith("/uploads/")) {
    key = url.slice("/uploads/".length);
    where = "local";
  } else {
    try {
      const u = new URL(url);
      if (u.protocol === "https:" && BLOB_HOST.test(u.hostname)) {
        key = decodeURIComponent(u.pathname.slice(1));
        where = "vercel-blob";
      }
    } catch {
      /* not a URL */
    }
  }
  const m = key ? KEY.exec(key) : null;
  if (!key || !where || !m || m[1] !== userId || kindOfExt(m[3]) !== kind) throw badInput("File tải lên không hợp lệ.");
  return { driver: where, url, key };
}

/** Confirms an uploaded file exists, belongs to the user and is within limits. Returns its URL. */
export async function verifyUpload(userId: string, url: unknown, kind: UploadKind): Promise<string> {
  const f = locate(userId, url, kind);
  const max = UPLOAD_RULES[kind].maxBytes;
  try {
    const size = f.driver === "local" ? (await stat(path.join(LOCAL_ROOT, f.key))).size : (await head(f.url)).size;
    if (size > max) throw badInput(`File lớn quá ${mb(max)}.`);
  } catch (e) {
    if (e instanceof ServiceError) throw e;
    throw badInput("Không tìm thấy file đã tải lên. Thử tải lại.");
  }
  return f.url;
}

export async function readUploadText(userId: string, url: string, kind: UploadKind): Promise<string> {
  const f = locate(userId, url, kind);
  if (f.driver === "local") return readFile(path.join(LOCAL_ROOT, f.key), "utf8");
  const res = await fetch(f.url, { cache: "no-store" });
  if (!res.ok) throw badInput("Không đọc được file đã tải lên.");
  return res.text();
}

/** Best-effort removal; a leftover file is harmless, a failed post delete is not. */
export async function deleteUploads(urls: string[]) {
  // Only files we stored: seeded posts point at Unsplash and must be left alone.
  const blob = urls.filter((u) => {
    try {
      return BLOB_HOST.test(new URL(u).hostname);
    } catch {
      return false;
    }
  });
  const local = urls.filter((u) => KEY.test(u.slice("/uploads/".length)) && u.startsWith("/uploads/"));
  try {
    if (blob.length && process.env.BLOB_READ_WRITE_TOKEN) await del(blob);
    for (const u of local) await unlink(path.join(LOCAL_ROOT, u.slice("/uploads/".length))).catch(() => {});
  } catch (e) {
    console.error("deleteUploads failed", e);
  }
}
