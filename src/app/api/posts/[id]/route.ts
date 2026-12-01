import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { deletePost, getPost } from "@/lib/services/posts";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/posts/:id
export const GET = api(async (_req, ctx: Ctx) => {
  const user = await getCurrentUser();
  return NextResponse.json({ post: await getPost(user.id, (await ctx.params).id) });
});

// DELETE /api/posts/:id: delete one of your posts and its files
export const DELETE = api(async (_req, ctx: Ctx) => {
  const user = await getCurrentUser();
  await deletePost(user.id, (await ctx.params).id);
  return NextResponse.json({ ok: true });
});
