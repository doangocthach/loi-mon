import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE, adminConfigured, adminSessionFor } from "@/lib/admin";
import { api, readJson } from "@/lib/api";
import { ServiceError } from "@/lib/errors";

// POST /api/admin/session { key }: sign in to /admin
export const POST = api(async (req) => {
  if (!adminConfigured()) {
    throw new ServiceError("admin_disabled", "Trang quản trị chưa bật: đặt biến môi trường ADMIN_KEY.", 403);
  }
  const { key } = await readJson(req);
  const session = typeof key === "string" ? adminSessionFor(key) : null;
  if (!session) throw new ServiceError("wrong_key", "Sai mật khẩu quản trị.", 401);
  (await cookies()).set(ADMIN_COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });
  return NextResponse.json({ ok: true });
});

// DELETE /api/admin/session: sign out
export const DELETE = api(async () => {
  (await cookies()).delete(ADMIN_COOKIE);
  return NextResponse.json({ ok: true });
});
