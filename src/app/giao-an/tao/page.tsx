import type { Metadata } from "next";
import { ProgramBuilder } from "@/components/program/ProgramBuilder";
import { blankDraft, firstTenKTemplate, summitReadyTemplate } from "@/lib/program-templates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tạo giáo án", robots: { index: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

const TEMPLATES = { "len-dinh": summitReadyTemplate, "10k": firstTenKTemplate } as const;

// /giao-an/tao?mau=len-dinh|10k starts from a template; the first save creates the program.
export default async function NewProgramPage({ searchParams }: { searchParams: SP }) {
  const { mau } = await searchParams;
  const make = typeof mau === "string" && mau in TEMPLATES ? TEMPLATES[mau as keyof typeof TEMPLATES] : blankDraft;
  return <ProgramBuilder programId={null} initial={{ ...make(), published: false }} />;
}
