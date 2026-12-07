// Attaching training programs to Khám phá posts, against a real Postgres (TEST_DATABASE_URL).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "./test-db";

describe.skipIf(!testDatabaseUrl())("programs attached to posts (database)", () => {
  let db: typeof import("@/lib/db").db;
  let posts: typeof import("@/lib/services/posts");
  let template: typeof import("@/lib/program-templates").firstTenKTemplate;
  const TRAINER = "trainer";
  const OTHER = "other";

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    posts = await import("@/lib/services/posts");
    ({ firstTenKTemplate: template } = await import("@/lib/program-templates"));
  });
  afterAll(async () => {
    await db?.$disconnect();
  });

  let published: string;
  let draft: string;
  let othersProgram: string;
  beforeEach(async () => {
    const tables = await db.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
    await db.user.createMany({ data: [{ id: TRAINER, name: "Huấn luyện viên" }, { id: OTHER, name: "Người khác" }] });
    const make = (creatorId: string, isPublished: boolean) => {
      const d = template();
      return db.program.create({ data: { ...d, structure: d.structure, creatorId, published: isPublished }, select: { id: true } });
    };
    published = (await make(TRAINER, true)).id;
    draft = (await make(TRAINER, false)).id;
    othersProgram = (await make(OTHER, true)).id;
  });

  it("attaches the author's own published program, even without text", async () => {
    const { post } = await posts.createPost(TRAINER, { program: published });
    expect(post.program).toMatchObject({ id: published, weeks: 4, published: true });
    expect(post.program?.loads).toHaveLength(4);
  });

  it("refuses drafts and other people's programs", async () => {
    await expect(posts.createPost(TRAINER, { text: "x", program: draft })).rejects.toMatchObject({ code: "invalid_input" });
    await expect(posts.createPost(TRAINER, { text: "x", program: othersProgram })).rejects.toMatchObject({ code: "invalid_input" });
  });

  it("filters the Giáo án tab and hides unpublished programs from readers", async () => {
    await posts.createPost(TRAINER, { text: "Giáo án mới", program: published });
    await posts.createPost(TRAINER, { text: "Bài thường" });

    const tab = await posts.listPosts({ viewerId: OTHER, withProgram: true });
    expect(tab.posts.map((p) => p.text)).toEqual(["Giáo án mới"]);

    await db.program.update({ where: { id: published }, data: { published: false } });
    expect((await posts.listPosts({ viewerId: OTHER, withProgram: true })).posts).toHaveLength(0);
    const [forReader] = (await posts.listPosts({ viewerId: OTHER, authorId: TRAINER })).posts.filter((p) => p.text === "Giáo án mới");
    const [forOwner] = (await posts.listPosts({ viewerId: TRAINER, authorId: TRAINER })).posts.filter((p) => p.text === "Giáo án mới");
    expect(forReader.program).toBeNull();
    expect(forOwner.program).toMatchObject({ id: published, published: false });
  });

  it("keeps the post when its program is deleted", async () => {
    const { post } = await posts.createPost(TRAINER, { text: "Còn ở lại", program: published });
    await db.program.delete({ where: { id: published } });
    const after = await posts.getPost(TRAINER, post.id);
    expect(after.text).toBe("Còn ở lại");
    expect(after.program).toBeNull();
  });
});
