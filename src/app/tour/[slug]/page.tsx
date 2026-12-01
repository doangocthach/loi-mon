import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, Flag, Footprints, MapPin, Route, ShieldCheck, TrendingUp } from "lucide-react";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { ElevationChart } from "@/components/ElevationChart";
import { Gallery } from "@/components/Gallery";
import { duration, durationMin, formatDate, km, num, relativeDay, vnd } from "@/lib/format";
import { getTour } from "@/lib/services/listings";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const tour = await getTour((await params).slug);
  return tour ? { title: tour.title, description: tour.description } : { title: "Không tìm thấy tour" };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export default async function TourPage({ params }: { params: Params }) {
  const tour = await getTour((await params).slug);
  if (!tour) notFound();
  const a = tour.attributes;

  const facts = [
    { icon: TrendingUp, label: "Đỉnh", value: `${num(tour.place.altitude)} m` },
    { icon: Footprints, label: "Xuất phát", value: `${num(a.startAltitude)} m` },
    { icon: Route, label: "Quãng đường", value: `${a.distanceKm} km` },
    { icon: Clock, label: "Thời gian", value: duration(a.days) },
  ];

  return (
    <>
      <Link href="/#tours" className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Tất cả tour
      </Link>

      <header className="mt-4 mb-6">
        <h1 className="text-[clamp(2.2rem,5vw,3.6rem)]">{tour.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-orange" aria-hidden="true" />
            {tour.place.region}
          </span>
          <DifficultyBadge level={a.difficulty} />
          {tour.provider.verified && (
            <span className="flex items-center gap-1.5 font-medium text-green-deep">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {tour.provider.name}, đã xác minh giấy phép
            </span>
          )}
        </div>
      </header>

      <Gallery photos={tour.photos} />

      <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1fr_360px]">
        <article className="min-w-0">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-line sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-surface p-4">
                <Icon className="h-5 w-5 text-orange" aria-hidden="true" />
                <dt className="mt-3 text-xs text-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-8 max-w-[62ch] text-lg">{tour.description}</p>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Độ cao tuyến</h2>
            <ElevationChart profile={a.elevationProfile} distanceKm={a.distanceKm} name={tour.title} />
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Lịch trình</h2>
            <ol className="relative border-l-2 border-green-soft pl-7">
              {a.itinerary.map((step, i) => (
                <li key={i} className="relative pb-6 last:pb-0">
                  <span className="absolute top-1 -left-[37px] h-4 w-4 rounded-full border-[3px] border-white bg-green" aria-hidden="true" />
                  <p className="font-semibold">Ngày {i + 1}</p>
                  <p className="mt-1 text-muted">{step}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Giá đã gồm</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {a.included.map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-green-soft">
                    <Check className="h-3.5 w-3.5 text-green-deep" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {x}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Đơn vị tổ chức</h2>
            <div className="flex gap-4 rounded-3xl border border-line p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-soft font-bold text-green-deep">
                {initials(tour.provider.name)}
              </span>
              <div>
                <p className="font-semibold">{tour.provider.name}</p>
                {tour.provider.verified && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-green-deep">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Đã xác minh giấy phép lữ hành
                  </p>
                )}
                <p className="mt-2 text-sm text-muted">Đơn vị này tổ chức và chịu trách nhiệm về chuyến đi. Lối Mòn là nơi đặt chỗ.</p>
              </div>
            </div>
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Nhật ký từ tour này</h2>
            {tour.posts.length === 0 ? (
              <p className="rounded-3xl bg-surface p-6 text-muted">Chưa ai viết về tour này.</p>
            ) : (
              <div className="space-y-8">
                {tour.posts.map((p) => (
                  <article key={p.id}>
                    <header className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-orange-soft text-sm font-bold text-orange-deep">
                        {initials(p.author)}
                      </span>
                      <div>
                        <p className="font-semibold">{p.author}</p>
                        <p className="text-xs text-muted">{relativeDay(p.createdAt)}</p>
                      </div>
                    </header>
                    <p className="mt-3">{p.text}</p>
                    {p.photos[0] && (
                      <figure className="mt-4">
                        <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-surface">
                          <Image src={p.photos[0].url} alt={p.photos[0].alt} fill sizes="(min-width: 1024px) 760px, 100vw" className="object-cover" />
                        </div>
                        {p.photos[0].credit && <figcaption className="mt-1.5 text-xs text-muted">Ảnh: {p.photos[0].credit}</figcaption>}
                      </figure>
                    )}
                    {p.track && (
                      <dl className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3">
                        {[
                          ["Quãng đường", km(p.track.distanceKm)],
                          ["Leo cao", `${num(p.track.elevationGain)} m`],
                          ["Thời gian", durationMin(p.track.durationMin)],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-xs text-muted">{k}</dt>
                            <dd className="font-semibold">{v}</dd>
                          </div>
                        ))}
                        {p.track.summitReached && (
                          <span className="flex items-center gap-1.5 rounded-full bg-orange-soft px-3 py-1 text-xs font-semibold text-orange-deep">
                            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                            Đã lên tới đỉnh
                          </span>
                        )}
                      </dl>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </article>

        <aside className="rounded-3xl border border-line p-6 shadow-[0_12px_40px_-16px_rgba(14,26,19,.18)] lg:sticky lg:top-24">
          <p>
            <b className="text-2xl font-bold">{vnd(tour.basePrice)}</b>
            <span className="text-muted"> / người</span>
          </p>
          <p className="mt-1 text-sm text-muted">Cọc 30% để giữ chỗ.</p>
          <h2 className="mt-6 mb-3 text-base">Lịch khởi hành</h2>
          {tour.departures.length === 0 ? (
            <p className="text-sm text-muted">Chưa có lịch mới. Quay lại sau hoặc xem tour khác.</p>
          ) : (
            <ul className="space-y-2">
              {tour.departures.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-2xl bg-surface px-4 py-3">
                  <span className={d.left === 0 ? "text-muted line-through" : "font-medium"}>{formatDate(d.date)}</span>
                  <span
                    className={`text-xs font-semibold ${
                      d.left === 0 ? "text-muted" : d.left <= 4 ? "text-orange-deep" : "text-green-deep"
                    }`}
                  >
                    {d.left === 0 ? "Hết chỗ" : `Còn ${d.left} chỗ`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
