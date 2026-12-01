// Browser side of uploads: ask /api/uploads for a ticket, then send the file straight to storage.
import { ApiError, callApi } from "@/lib/client";
import { mb, UPLOAD_RULES, type UploadKind, type UploadTicket } from "@/lib/uploads";

const MAX_EDGE = 2560;

/**
 * Re-encodes a photo as JPEG, at most 2560 px on the long edge. Phone photos shrink to a
 * few hundred KB, and re-encoding drops EXIF data such as the GPS position of where it was taken.
 * Falls back to the original file if the browser cannot decode it.
 */
export async function preparePhoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (blob) return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    /* fall through */
  }
  if (!UPLOAD_RULES.photo.types[file.type]) throw new ApiError(`Không đọc được ảnh "${file.name}". Chọn ảnh JPEG hoặc PNG.`, "bad_photo", 400);
  return file;
}

export async function uploadFile(kind: UploadKind, file: File): Promise<string> {
  const contentType = kind === "gpx" ? "application/gpx+xml" : file.type;
  const max = UPLOAD_RULES[kind].maxBytes;
  if (file.size > max) throw new ApiError(`"${file.name}" lớn quá ${mb(max)}.`, "too_large", 400);

  const { ticket } = await callApi<{ ticket: UploadTicket }>("/api/uploads", {
    body: { kind, contentType, size: file.size },
  });

  if (ticket.driver === "local") {
    const res = await fetch(ticket.uploadUrl, { method: "PUT", headers: { "Content-Type": contentType }, body: file });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new ApiError(data?.error ?? "Tải file lên thất bại.", "upload_failed", res.status);
    }
    return ticket.url;
  }

  const { put } = await import("@vercel/blob/client");
  try {
    const blob = await put(ticket.pathname, file, { access: "public", token: ticket.token, contentType });
    return blob.url;
  } catch {
    throw new ApiError("Tải file lên thất bại. Kiểm tra mạng rồi thử lại.", "upload_failed", 0);
  }
}
