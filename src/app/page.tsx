import Image from "next/image";
import Link from "next/link";
import { SortSelect } from "@/components/SortSelect";
import { TourCard } from "@/components/TourCard";
import { listTours, parseDifficulty, parseSort } from "@/lib/services/listings";
import { HERO_PHOTO } from "@/lib/site";
import { DIFFICULTY_LABEL, type Difficulty } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const level = parseDifficulty(sp.level);
  const sort = parseSort(sp.sort);
  const all = await listTours({ sort });
  const tours = level ? all.filter((t) => t.attributes.difficulty === level) : all;

  const hrefFor = (l: Difficulty | null) => {
    const q = new URLSearchParams();
    if (l) q.set("level", String(l));
    if (sort !== "suggested") q.set("sort", sort);
    return `${q.size ? `/?${q}` : "/"}#tours`;
  };

  return (
    <>
      <section className="relative mt-5 h-[min(76vh,640px)] min-h-[460px] overflow-hidden rounded-[28px] bg-ink">
        <Image src={HERO_PHOTO.url} alt={HERO_PHOTO.alt} fill preload sizes="(min-width: 1200px) 1160px, 100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-10">
          <h1 className="max-w-[13ch] text-[clamp(2.4rem,6.5vw,4.6rem)]">Chọn đỉnh, chọn ngày, lên đường.</h1>
          <p className="mt-4 max-w-[38ch] text-white/85 sm:text-lg">
            Tour trekking Tây Bắc từ các đơn vị có giấy phép lữ hành, kèm nhật ký của người đã đi.
          </p>
          <Link href="#tours" className="mt-7 inline-flex rounded-full bg-green px-6 py-3 font-semibold text-green-ink hover:brightness-95">
            Xem tour sắp đi
          </Link>
        </div>
        {HERO_PHOTO.credit && (
          <a
            href={HERO_PHOTO.creditUrl ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="absolute right-4 bottom-3 hidden text-xs text-white/70 hover:text-white sm:block"
          >
            Ảnh: {HERO_PHOTO.credit}
          </a>
        )}
      </section>

      <section id="tours" className="pt-14">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-[clamp(1.6rem,3vw,2.2rem)]">Tour sắp khởi hành</h2>
          <p className="text-sm text-muted">{tours.length} tour</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <nav aria-label="Lọc theo độ khó" className="flex flex-wrap gap-2">
            {([null, 1, 2, 3] as const).map((l) => {
              const active = level === l;
              return (
                <Link
                  key={l ?? "all"}
                  href={hrefFor(l)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={`rounded-full px-4 py-2 text-sm font-medium ${
                    active ? "bg-green text-green-ink" : "bg-surface hover:bg-green-soft"
                  }`}
                >
                  {l ? DIFFICULTY_LABEL[l] : "Tất cả"}
                </Link>
              );
            })}
          </nav>
          <SortSelect value={sort} level={level} />
        </div>

        {tours.length === 0 ? (
          <p className="mt-10 rounded-3xl bg-surface p-8 text-muted">
            Chưa có tour ở mức này.{" "}
            <Link href={hrefFor(null)} className="font-medium text-green-deep underline">
              Xem tất cả tour
            </Link>
          </p>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((t) => (
              <TourCard key={t.slug} tour={t} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
