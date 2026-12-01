// v1 has no accounts, so /admin is guarded by one shared password: ADMIN_KEY.
// The browser keeps a hash of it in an httpOnly cookie; scripts and the future
// mobile app can send `Authorization: Bearer <ADMIN_KEY>` instead.
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { ServiceError } from "@/lib/errors";

export const ADMIN_COOKIE = "lm_admin";
export const ADMIN_COOKIE_MAX_AGE = 7 * 24 * 3600;

const digest = (key: string) => createHash("sha256").update(`loimon-admin:${key}`).digest();

export const adminConfigured = () => Boolean(process.env.ADMIN_KEY);

function matches(candidate: Buffer) {
  const key = process.env.ADMIN_KEY;
  if (!key) return false;
  const expected = digest(key);
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/** Cookie value for a correct key, or null when the key is wrong or admin is disabled. */
export function adminSessionFor(key: string): string | null {
  const d = digest(key);
  return matches(d) ? d.toString("hex") : null;
}

export async function isAdmin(): Promise<boolean> {
  if (!adminConfigured()) return false;
  const cookie = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (cookie && /^[0-9a-f]{64}$/.test(cookie) && matches(Buffer.from(cookie, "hex"))) return true;
  const auth = (await headers()).get("authorization");
  return Boolean(auth?.startsWith("Bearer ") && matches(digest(auth.slice(7))));
}

export async function requireAdmin() {
  if (await isAdmin()) return;
  throw new ServiceError(
    "unauthorized",
    adminConfigured() ? "Cần đăng nhập quản trị." : "Trang quản trị chưa bật: đặt biến môi trường ADMIN_KEY.",
    401,
  );
}
