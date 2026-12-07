// Sample training programs. Upserts by fixed id, so it is safe to run on a database that
// already has data: `npx tsx -e "import('./prisma/seed-programs.ts').then((m) => m.seedPrograms())"`.
import "dotenv/config";
import { db } from "../src/lib/db";
import { firstTenKTemplate, summitReadyTemplate } from "../src/lib/program-templates";

// Trainers introducing their programs on Khám phá.
const POSTS = [
  {
    id: "post-program-len-dinh",
    userId: "user-quan",
    programId: "program-len-dinh",
    hoursAgo: 20,
    text: "Nhiều bạn hỏi mình nên tập gì trước khi đi Lảo Thẩn lần đầu. Mình soạn lại thành giáo án 6 tuần: 3–4 buổi một tuần, tăng dần cầu thang và đi bộ đeo balo, tuần cuối giảm tải để lên đường thật khỏe.",
  },
  {
    id: "post-program-10k",
    userId: "user-minh-anh",
    programId: "program-10k",
    hoursAgo: 60,
    text: "Sau chuyến Lảo Thẩn mình tập chạy để chuẩn bị cho đỉnh tiếp theo. Đây là 4 tuần mình dùng để chạy được 10K đầu tiên, để miễn phí cho mọi người.",
  },
];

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
  for (const { id, hoursAgo, ...post } of POSTS) {
    await db.post.upsert({
      where: { id },
      create: { id, ...post, createdAt: new Date(Date.now() - hoursAgo * 3600_000) },
      update: { text: post.text, programId: post.programId },
    });
  }
  return SAMPLES.length;
}
