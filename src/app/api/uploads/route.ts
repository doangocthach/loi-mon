import { NextResponse } from "next/server";
import { api, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { createUpload } from "@/lib/storage";
import { oneOf } from "@/lib/validate";

// POST /api/uploads { kind: "photo" | "gpx", contentType, size }
// Returns an UploadTicket (src/lib/uploads.ts) telling the client where to send the file.
export const POST = api(async (req) => {
  const user = await getCurrentUser();
  const body = await readJson(req);
  const kind = oneOf(body.kind, ["photo", "gpx"] as const, "photo");
  const ticket = await createUpload(user.id, kind, String(body.contentType ?? ""), Number(body.size));
  return NextResponse.json({ ticket });
});
