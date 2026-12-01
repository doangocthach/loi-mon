import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { writeLocalUpload } from "@/lib/storage";

// PUT /api/uploads/local?key=posts/<userId>/<name>: dev-only stand-in for Vercel Blob.
// Answers 404 whenever Blob is configured or the app runs in production.
export const PUT = api(async (req) => {
  const user = await getCurrentUser();
  const key = new URL(req.url).searchParams.get("key") ?? "";
  await writeLocalUpload(user.id, key, req.headers.get("content-type") ?? "", await req.arrayBuffer());
  return NextResponse.json({ url: `/uploads/${key}` }, { status: 201 });
});
