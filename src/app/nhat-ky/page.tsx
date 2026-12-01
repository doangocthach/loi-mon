import type { Metadata } from "next";
import { FeedList } from "@/components/FeedList";
import { PostComposer } from "@/components/PostComposer";
import { getCurrentUser } from "@/lib/current-user";
import { listTourOptions } from "@/lib/services/listings";
import { listPosts } from "@/lib/services/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Nhật ký",
  description: "Nhật ký, ảnh và đường đi GPS từ những người đã leo các đỉnh Tây Bắc.",
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function JournalPage({ searchParams }: { searchParams: SP }) {
  const { tour } = await searchParams;
  const user = await getCurrentUser();
  const [feed, tours] = await Promise.all([listPosts({ viewerId: user.id }), listTourOptions()]);

  return (
    <div className="mx-auto max-w-[680px] pt-10">
      <h1 className="text-[clamp(2rem,5vw,3rem)]">Nhật ký</h1>
      <p className="mt-2 text-muted">Chuyện, ảnh và đường đi từ những người đã lên đỉnh.</p>

      <section id="viet" aria-label="Viết nhật ký" className="mt-8">
        <PostComposer tours={tours} defaultTour={typeof tour === "string" ? tour : undefined} />
      </section>

      <section aria-label="Bài mới" className="mt-10">
        <FeedList
          initial={feed.posts}
          nextCursor={feed.nextCursor}
          empty={<p className="rounded-3xl bg-surface p-8 text-muted">Chưa có nhật ký nào. Hãy là người đầu tiên kể về chuyến đi của bạn.</p>}
        />
      </section>
    </div>
  );
}
