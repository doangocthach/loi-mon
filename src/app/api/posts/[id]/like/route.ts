import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { setLike } from "@/lib/services/posts";

type Ctx = { params: Promise<{ id: string }> };

// PUT /api/posts/:id/like and DELETE /api/posts/:id/like. Both are idempotent.
export const PUT = api(async (_req, ctx: Ctx) => {
  const user = await getCurrentUser();
  return NextResponse.json(await setLike(user.id, (await ctx.params).id, true));
});

export const DELETE = api(async (_req, ctx: Ctx) => {
  const user = await getCurrentUser();
  return NextResponse.json(await setLike(user.id, (await ctx.params).id, false));
});
