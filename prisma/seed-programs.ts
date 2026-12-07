// Sample training programs. Upserts by fixed id, so it is safe to run on a database that
// already has data: `npx tsx -e "import('./prisma/seed-programs.ts').then((m) => m.seedPrograms())"`.
import "dotenv/config";
import { db } from "../src/lib/db";
import { firstTenKTemplate, summitReadyTemplate } from "../src/lib/program-templates";

const SAMPLES = [
  { id: "program-len-dinh", creatorId: "user-quan", make: summitReadyTemplate },
  { id: "program-10k", creatorId: "user-minh-anh", make: firstTenKTemplate },
];

export async function seedPrograms() {
  for (const { id, creatorId, make } of SAMPLES) {
    const d = make();
    const data = { ...d, structure: d.structure, creatorId, published: true };
    await db.program.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
  return SAMPLES.length;
}
