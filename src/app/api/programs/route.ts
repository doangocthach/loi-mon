import { NextResponse } from "next/server";
import { api, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { createProgram, listPrograms } from "@/lib/services/programs";

// GET /api/programs?mine=1&creator=<userId> → { programs } (summaries, no structure)
export const GET = api(async (req) => {
  const me = await getCurrentUser();
  const q = new URL(req.url).searchParams;
  const programs = await listPrograms(me.id, { mine: q.get("mine") === "1", creatorId: q.get("creator") ?? undefined });
  return NextResponse.json({ programs });
});

// POST /api/programs { title, summary, sport, level, priceVnd, theme, structure, published? } → 201 { program }
// structure: ProgramStructure in src/lib/programs.ts (weeks → 7 days → sessions → steps)
export const POST = api(async (req) => {
  const me = await getCurrentUser();
  const program = await createProgram(me.id, await readJson(req));
  return NextResponse.json({ program }, { status: 201 });
});
