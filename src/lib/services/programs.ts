import { db } from "@/lib/db";
import { badInput, notFound } from "@/lib/errors";
import { parseDraft, parseStructure, programStats, ProgramInputError, SPORTS, THEMES, type ProgramDraft, type ProgramStructure, type Sport, type Theme } from "@/lib/programs";

export type ProgramSummary = {
  id: string;
  title: string;
  summary: string;
  sport: Sport;
  level: 1 | 2 | 3;
  priceVnd: number;
  theme: Theme;
  published: boolean;
  updatedAt: string;
  creator: { id: string; name: string };
  stats: ReturnType<typeof programStats>;
};
export type ProgramView = ProgramSummary & { structure: ProgramStructure; mine: boolean };

const SELECT = {
  id: true,
  title: true,
  summary: true,
  sport: true,
  level: true,
  priceVnd: true,
  theme: true,
  published: true,
  updatedAt: true,
  structure: true,
  creatorId: true,
  creator: { select: { id: true, name: true } },
} as const;

type Row = {
  id: string;
  title: string;
  summary: string;
  sport: string;
  level: number;
  priceVnd: number;
  theme: string;
  published: boolean;
  updatedAt: Date;
  structure: unknown;
  creatorId: string;
  creator: { id: string; name: string };
};

function toView(r: Row, viewerId: string): ProgramView {
  let structure: ProgramStructure;
  try {
    structure = parseStructure(r.structure);
  } catch {
    structure = { weeks: [] };
  }
  return {
    id: r.id,
    title: r.title,
    summary: r.summary,
    sport: SPORTS.includes(r.sport as Sport) ? (r.sport as Sport) : "other",
    level: (r.level === 2 || r.level === 3 ? r.level : 1) as 1 | 2 | 3,
    priceVnd: r.priceVnd,
    theme: THEMES.includes(r.theme as Theme) ? (r.theme as Theme) : "brand",
    published: r.published,
    updatedAt: r.updatedAt.toISOString(),
    creator: r.creator,
    stats: programStats(structure),
    structure,
    mine: r.creatorId === viewerId,
  };
}

const summary = ({ structure: _s, mine: _m, ...rest }: ProgramView): ProgramSummary => rest;

function draftFrom(input: Record<string, unknown>): ProgramDraft {
  try {
    return parseDraft(input);
  } catch (e) {
    if (e instanceof ProgramInputError) throw badInput(e.message);
    throw e;
  }
}

/** Published programs, newest first, plus the viewer's own drafts when `mine` is set. */
export async function listPrograms(viewerId: string, opts: { mine?: boolean; creatorId?: string } = {}): Promise<ProgramSummary[]> {
  const rows = await db.program.findMany({
    where: opts.mine ? { creatorId: viewerId } : { published: true, ...(opts.creatorId ? { creatorId: opts.creatorId } : {}) },
    orderBy: { updatedAt: "desc" },
    take: 60,
    select: SELECT,
  });
  return rows.map((r) => summary(toView(r, viewerId)));
}

/** A published program, or one of the viewer's own drafts. */
export async function getProgram(viewerId: string, id: string): Promise<ProgramView> {
  const r = await db.program.findFirst({ where: { id, OR: [{ published: true }, { creatorId: viewerId }] }, select: SELECT });
  if (!r) throw notFound("Không tìm thấy giáo án này.");
  return toView(r, viewerId);
}

export async function createProgram(viewerId: string, input: Record<string, unknown>): Promise<ProgramView> {
  const d = draftFrom(input);
  const r = await db.program.create({
    data: { ...d, structure: d.structure, creatorId: viewerId, published: input.published === true },
    select: SELECT,
  });
  return toView(r, viewerId);
}

export async function updateProgram(viewerId: string, id: string, input: Record<string, unknown>): Promise<ProgramView> {
  const d = draftFrom(input);
  const updated = await db.program.updateMany({
    where: { id, creatorId: viewerId },
    data: { ...d, structure: d.structure, ...(typeof input.published === "boolean" ? { published: input.published } : {}) },
  });
  if (updated.count === 0) throw notFound("Không tìm thấy giáo án này.");
  return getProgram(viewerId, id);
}

export async function deleteProgram(viewerId: string, id: string) {
  const deleted = await db.program.deleteMany({ where: { id, creatorId: viewerId } });
  if (deleted.count === 0) throw notFound("Không tìm thấy giáo án này.");
}
