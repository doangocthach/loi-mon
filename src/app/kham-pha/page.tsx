import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Compass, Flag, Users } from "lucide-react";
import { FeedList } from "@/components/FeedList";
import { PostComposer } from "@/components/PostComposer";
import { UserSuggestions } from "@/components/UserSuggestions";
import { getCurrentUser } from "@/lib/current-user";
import { listTourOptions } from "@/lib/services/listings";
import { listPosts } from "@/lib/services/posts";
import { listPrograms } from "@/lib/services/programs";
import { suggestUsers } from "@/lib/services/users";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Khám phá",
  description: "Ảnh, đường đi GPS và kinh nghiệm thật từ những người vừa leo các đỉnh Tây Bắc.",
};

type SP = Promise<Record<string, string | string[] | undefined>>;

const TABS = [
  { key: "tat-ca", label: "Tất cả", icon: Compass },
  { key: "dang-theo-doi", label: "Đang theo dõi", icon: Users },
  { key: "giao-an", label: "Giáo án", icon: ClipboardList },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default async function DiscoverPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === sp.tab) ? (sp.tab as TabKey) : "tat-ca";
  const followingOnly = tab === "dang-theo-doi";
  const withProgram = tab === "giao-an";
  const user = await getCurrentUser();
  const [feed, tours, suggestions, mine] = await Promise.all([
    listPosts({ viewerId: user.id, followingOnly, withProgram }),
    listTourOptions(),
    suggestUsers(user.id),
    listPrograms(user.id, { mine: true }),
  ]);
  const attachable = mine.filter((p) => p.published).map((p) => ({ id: p.id, title: p.title, theme: p.theme }));

  return (
    <div className="pt-5">
      <section className="bg-grad-night relative overflow-hidden rounded-[28px] px-6 py-10 text-white shadow-lift sm:px-10 sm:py-14">
        <div className="bg-grad-brand absolute -top-24 -right-16 h-72 w-72 rounded-full opacity-30 blur-3xl" aria-hidden="true" />
        <div className="bg-grad-sun absolute -right-10 -bottom-32 h-64 w-64 rounded-full opacity-25 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <span className="chip glass-dark">
            <Flag className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
            Cộng đồng Lối Mòn
          </span>
          <h1 className="mt-4 text-[clamp(2.2rem,5.5vw,3.8rem)]">
            <span className="text-grad-glow">Khám phá</span> những con đường vừa được đi
          </h1>
          <p className="mt-3 max-w-[48ch] text-white/75 sm:text-lg">
            Ảnh, đường đi GPS, giáo án và kinh nghiệm thật từ những người vừa xuống núi. Theo dõi người bạn thích để không bỏ lỡ chuyến nào.
          </p>
          <nav aria-label="Chọn nguồn bài" className="glass-dark mt-7 inline-flex rounded-xl p-1">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <Link
                  key={key}
                  href={key === "tat-ca" ? "/kham-pha" : `/kham-pha?tab=${key}`}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                    active ? "bg-white text-ink shadow-card" : "text-white/75 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-teal" : ""}`} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section id="chia-se" aria-label="Chia sẻ chuyến đi">
            <PostComposer
              tours={tours}
              defaultTour={typeof sp.tour === "string" ? sp.tour : undefined}
              programs={attachable}
              defaultProgram={typeof sp["giao-an"] === "string" ? sp["giao-an"] : undefined}
            />
          </section>

          <section aria-label={followingOnly ? "Bài của người bạn theo dõi" : withProgram ? "Bài kèm giáo án" : "Bài mới"}>
            <FeedList
              key={tab}
              initial={feed.posts}
              nextCursor={feed.nextCursor}
              filter={followingOnly ? { feed: "following" } : withProgram ? { feed: "programs" } : undefined}
              empty={
                followingOnly ? (
                  <div className="card p-8">
                    <p className="font-bold">Chưa có bài nào từ người bạn theo dõi.</p>
                    <p className="mt-1 text-muted">Theo dõi vài người bên dưới, bài mới của họ sẽ hiện ở đây.</p>
                    <div className="mt-5 lg:hidden">
                      <UserSuggestions users={suggestions} />
                    </div>
                  </div>
                ) : withProgram ? (
                  <div className="card p-8">
                    <p className="font-bold">Chưa có bài nào kèm giáo án.</p>
                    <p className="mt-1 text-muted">Soạn giáo án bằng kéo thả, xuất bản, rồi gắn vào bài chia sẻ để mọi người thấy.</p>
                    <Link href="/giao-an/tao" className="btn btn-primary mt-4">
                      Tạo giáo án
                    </Link>
                  </div>
                ) : (
                  <p className="card p-8 text-muted">Chưa có bài nào. Hãy là người đầu tiên chia sẻ chuyến đi.</p>
                )
              }
            />
          </section>
        </div>

        <aside className="hidden space-y-6 lg:sticky lg:top-24 lg:block">
          <UserSuggestions users={suggestions} />
          <section className="bg-grad-night relative overflow-hidden rounded-[1.25rem] p-5 text-white shadow-card">
            <div className="bg-grad-sun absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-30 blur-2xl" aria-hidden="true" />
            <p className="relative font-bold">Đăng track, mở khóa thành tựu</p>
            <p className="relative mt-1 text-sm text-white/70">
              Mỗi file GPX lên tới đỉnh được tính vào bộ sưu tập 8 đỉnh. Đi tour đặt qua Lối Mòn để được xác minh.
            </p>
            <Link href="/ho-so" className="btn btn-glass btn-sm relative mt-4">
              Xem thành tựu của tôi
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
