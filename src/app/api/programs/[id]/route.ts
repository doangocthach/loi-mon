import { NextResponse } from "next/server";
import { api, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { deleteProgram, getProgram, updateProgram } from "@/lib/services/programs";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/programs/:id → { program } (published, or your own draft)
export const GET = api(async (_req, ctx: Ctx) => {
  const me = await getCurrentUser();
  return NextResponse.json({ program: await getProgram(me.id, (await ctx.params).id) });
});

// PUT /api/programs/:id: replace your program (same body as POST)
export const PUT = api(async (req, ctx: Ctx) => {
  const me = await getCurrentUser();
  return NextResponse.json({ program: await updateProgram(me.id, (await ctx.params).id, await readJson(req)) });
});

// DELETE /api/programs/:id
export const DELETE = api(async (_req, ctx: Ctx) => {
  const me = await getCurrentUser();
  await deleteProgram(me.id, (await ctx.params).id);
  return NextResponse.json({ ok: true });
});
