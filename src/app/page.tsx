import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Compass, Mountain, Wallet } from "lucide-react";
import { PostTeaser } from "@/components/PostTeaser";
import { SortSelect } from "@/components/SortSelect";
import { TourCard } from "@/components/TourCard";
import { getCurrentUser } from "@/lib/current-user";
import { num } from "@/lib/format";
import { DEPOSIT_PERCENT } from "@/lib/pricing";
import { listTours, parseDifficulty, parseSort } from "@/lib/services/listings";
import { listPosts } from "@/lib/services/posts";
import { HERO_PHOTO } from "@/lib/site";
import { DIFFICULTY_LABEL, type Difficulty } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const level = parseDifficulty(sp.level);
  const sort = parseSort(sp.sort);
  const user = await getCurrentUser();
  const [all, latest] = await Promise.all([listTours({ sort }), listPosts({ viewerId: user.id, limit: 4, withPhotos: true })]);
  const tours = level ? all.filter((t) => t.attributes.difficulty === level) : all;
  const highest = Math.max(...all.map((t) => t.place.altitude));
  const providers = new Set(all.map((t) => t.providerName)).size;

  const hrefFor = (l: Difficulty | null) => {
    const q = new URLSearchParams();
    if (l) q.set("level", String(l));
    if (sort !== "suggested") q.set("sort", sort);
    return `${q.size ? `/?${q}` : "/"}#tours`;
  };

  const trust = [
    { icon: Mountain, value: `${all.length} đỉnh`, label: `cao nhất ${num(highest)} m` },
    { icon: BadgeCheck, value: `${providers} đơn vị`, label: "có giấy phép lữ hành" },
    { icon: Wallet, value: `Cọc ${DEPOSIT_PERCENT}%`, label: "trả phần còn lại khi đi" },
  ];

  return (
    <>
      <section className="relative mt-5 overflow-hidden rounded-[28px] bg-night shadow-lift">
        <div className="relative h-[min(78vh,660px)] min-h-[520px]">
          <Image src={HERO_PHOTO.url} alt={HERO_PHOTO.alt} fill preload sizes="(min-width: 1200px) 1160px, 100vw" className="object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-night via-night/45 to-night/5" aria-hidden="true" />
          <div className="bg-grad-brand absolute -bottom-40 -left-32 h-96 w-96 rounded-full opacity-30 mix-blend-screen blur-3xl" aria-hidden="true" />
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-10">
          <span className="chip glass-dark">
            <Compass className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
            Trekking Tây Bắc, từ 2.700 m trở lên
          </span>
          <h1 className="mt-4 max-w-[14ch] text-[clamp(2.4rem,6.5vw,4.8rem)]">
            Chọn đỉnh, chọn ngày, <span className="text-grad-glow">lên đường.</span>
          </h1>
          <p className="mt-4 max-w-[42ch] text-white/80 sm:text-lg">
            Tour từ các đơn vị có giấy phép lữ hành, kèm ảnh và đường đi GPS thật từ người vừa xuống núi.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="#tours" className="btn btn-primary">
              Xem tour sắp đi
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/kham-pha" className="btn btn-glass">
              Khám phá chia sẻ
            </Link>
          </div>

          <dl className="glass-dark mt-8 grid max-w-3xl grid-cols-3 divide-x divide-white/15 rounded-2xl">
            {trust.map(({ icon: Icon, value, label }) => (
              <div key={value} className="flex items-center gap-3 p-3 sm:p-4">
                <span className="bg-grad-brand hidden h-10 w-10 shrink-0 place-items-center rounded-xl text-green-ink sm:grid">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-sm font-extrabold sm:text-base">{value}</dt>
                  <dd className="text-xs text-white/65">{label}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
        {HERO_PHOTO.credit && (
          <a
            href={HERO_PHOTO.creditUrl ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="absolute top-4 right-4 hidden text-xs text-white/60 hover:text-white sm:block"
          >
            Ảnh: {HERO_PHOTO.credit}
          </a>
        )}
      </section>

      <section id="tours" className="pt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{tours.length} tour đang mở bán</p>
            <h2 className="mt-2 text-[clamp(1.7rem,3.2vw,2.4rem)]">Tour sắp khởi hành</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <nav aria-label="Lọc theo độ khó" className="flex rounded-xl border border-line bg-bg p-1 shadow-xs">
              {([null, 1, 2, 3] as const).map((l) => {
                const active = level === l;
                return (
                  <Link
                    key={l ?? "all"}
                    href={hrefFor(l)}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                      active ? "bg-grad-brand text-green-ink shadow-glow" : "text-muted hover:text-ink"
                    }`}
                  >
                    {l ? DIFFICULTY_LABEL[l] : "Tất cả"}
                  </Link>
                );
              })}
            </nav>
            <SortSelect value={sort} level={level} />
          </div>
        </div>

        {tours.length === 0 ? (
          <p className="card mt-10 p-8 text-muted">
            Chưa có tour ở mức này.{" "}
            <Link href={hrefFor(null)} className="font-semibold text-green-deep underline">
              Xem tất cả tour
            </Link>
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((t) => (
              <TourCard key={t.slug} tour={t} />
            ))}
          </div>
        )}
      </section>

      {latest.posts.length > 0 && (
        <section className="pt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Từ cộng đồng</p>
              <h2 className="mt-2 text-[clamp(1.7rem,3.2vw,2.4rem)]">Mới trên Khám phá</h2>
            </div>
            <Link href="/kham-pha" className="btn btn-secondary btn-sm">
              Xem tất cả
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="-mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {latest.posts.map((p) => (
              <div key={p.id} className="w-[72vw] shrink-0 snap-start sm:w-auto">
                <PostTeaser post={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
