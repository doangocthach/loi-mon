import { NextResponse } from "next/server";
import { badInput, ServiceError } from "@/lib/errors";

/**
 * Wraps a route handler so every API answers errors the same way:
 * ServiceError → `{ error, code }` with its status, anything unexpected → logged 500.
 */
export function api<Ctx>(handler: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx): Promise<Response> => {
    try {
      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof ServiceError) {
        return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
      }
      console.error(e);
      return NextResponse.json(
        { error: "Máy chủ đang gặp lỗi. Thử lại sau ít phút.", code: "server_error" },
        { status: 500 },
      );
    }
  };
}

/** Reads a JSON object body, or fails with a 400 the client can show. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw badInput("Dữ liệu gửi lên không hợp lệ.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw badInput("Dữ liệu gửi lên không hợp lệ.");
  return body as Record<string, unknown>;
}
