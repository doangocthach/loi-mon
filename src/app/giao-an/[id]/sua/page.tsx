import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProgramBuilder } from "@/components/program/ProgramBuilder";
import { getCurrentUser } from "@/lib/current-user";
import { ServiceError } from "@/lib/errors";
import { getProgram } from "@/lib/services/programs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sửa giáo án", robots: { index: false } };

export default async function EditProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  const p = await getProgram(me.id, (await params).id).catch((e) => {
    if (e instanceof ServiceError && e.status === 404) notFound();
    throw e;
  });
  if (!p.mine) notFound();
  return (
    <ProgramBuilder
      programId={p.id}
      initial={{ title: p.title, summary: p.summary, sport: p.sport, level: p.level, priceVnd: p.priceVnd, theme: p.theme, structure: p.structure, published: p.published }}
    />
  );
}
