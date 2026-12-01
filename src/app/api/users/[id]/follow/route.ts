import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { setFollow } from "@/lib/services/users";

type Ctx = { params: Promise<{ id: string }> };

// PUT /api/users/:id/follow and DELETE /api/users/:id/follow. Both idempotent; → { following, followers }
export const PUT = api(async (_req, ctx: Ctx) => {
  const me = await getCurrentUser();
  return NextResponse.json(await setFollow(me.id, (await ctx.params).id, true));
});

export const DELETE = api(async (_req, ctx: Ctx) => {
  const me = await getCurrentUser();
  return NextResponse.json(await setFollow(me.id, (await ctx.params).id, false));
});
