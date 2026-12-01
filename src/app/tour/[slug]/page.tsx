import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, Footprints, MapPin, Route, ShieldCheck, TrendingUp } from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { ElevationChart } from "@/components/ElevationChart";
import { Gallery } from "@/components/Gallery";
import { PostCard } from "@/components/PostCard";
import { StickyBookingBar } from "@/components/StickyBookingBar";
import { getCurrentUser } from "@/lib/current-user";
import { duration, initials, num, vnd } from "@/lib/format";
import { DEPOSIT_PERCENT } from "@/lib/pricing";
import { lastContact } from "@/lib/services/bookings";
import { getTour } from "@/lib/services/listings";
import { listPosts } from "@/lib/services/posts";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const tour = await getTour((await params).slug);
  return tour ? { title: tour.title, description: tour.description } : { title: "Không tìm thấy tour" };
}

export default async function TourPage({ params }: { params: Params }) {
  const tour = await getTour((await params).slug);
  if (!tour) notFound();
  const user = await getCurrentUser();
  const [contact, journal] = await Promise.all([
    lastContact(user.id),
    listPosts({ viewerId: user.id, listingId: tour.id, limit: 10 }),
  ]);
  const a = tour.attributes;

  const facts = [
    { icon: TrendingUp, label: "Đỉnh", value: `${num(tour.place.altitude)} m` },
    { icon: Footprints, label: "Xuất phát", value: `${num(a.startAltitude)} m` },
    { icon: Route, label: "Quãng đường", value: `${a.distanceKm} km` },
    { icon: Clock, label: "Thời gian", value: duration(a.days) },
  ];

  return (
    <>
      <Link href="/#tours" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Tất cả tour
      </Link>

      <header className="mt-4 mb-6">
        <p className="eyebrow">Tour trekking {duration(a.days).toLowerCase()}</p>
        <h1 className="mt-2 text-[clamp(2.3rem,5.2vw,3.8rem)]">{tour.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="chip bg-surface text-ink">
            <MapPin className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
            {tour.place.region}
          </span>
          <DifficultyBadge level={a.difficulty} />
          {journal.posts.length > 0 && (
            <span className="chip bg-orange-soft text-orange-deep">{journal.posts.length} chia sẻ từ người đã đi</span>
          )}
          {tour.provider.verified && (
            <span className="chip bg-green-soft text-green-deep">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {tour.provider.name}, đã xác minh giấy phép
            </span>
          )}
        </div>
      </header>

      <Gallery photos={tour.photos} />

      <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1fr_360px]">
        <article className="min-w-0">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }, i) => (
              <div key={label} className="card p-4">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${i === 0 ? "bg-grad-sun text-orange-ink shadow-sun" : "bg-orange-soft text-orange-deep"}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <dt className="mt-3 text-xs text-muted">{label}</dt>
                <dd className="text-lg font-extrabold">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-8 max-w-[62ch] text-lg">{tour.description}</p>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Độ cao tuyến</h2>
            <div className="card p-4 sm:p-6">
              <ElevationChart profile={a.elevationProfile} distanceKm={a.distanceKm} name={tour.title} />
            </div>
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Lịch trình</h2>
            <ol className="space-y-3">
              {a.itinerary.map((step, i) => (
                <li key={i} className="card flex gap-4 p-4">
                  <span className="bg-grad-brand grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-green-ink">
                    N{i + 1}
                  </span>
                  <div>
                    <p className="font-bold">Ngày {i + 1}</p>
                    <p className="mt-0.5 text-muted">{step}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Giá đã gồm</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {a.included.map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="bg-grad-brand mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full">
                    <Check className="h-3.5 w-3.5 text-green-ink" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {x}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12">
            <h2 className="mb-5 text-2xl">Đơn vị tổ chức</h2>
            <div className="card flex gap-4 p-5">
              <span className="bg-grad-night grid h-12 w-12 shrink-0 place-items-center rounded-xl font-extrabold text-white">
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
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl">Chia sẻ từ người đã đi</h2>
              <Link href={`/kham-pha?tour=${tour.slug}#chia-se`} className="btn btn-secondary btn-sm">
                Chia sẻ chuyến đi này
              </Link>
            </div>
            {journal.posts.length === 0 ? (
              <p className="card p-6 text-muted">Chưa ai chia sẻ về tour này.</p>
            ) : (
              <div className="space-y-5">
                {journal.posts.map((p) => (
                  <PostCard key={p.id} post={p} showTour={false} />
                ))}
              </div>
            )}
          </section>
        </article>

        <aside id="dat-cho" aria-label="Đặt chỗ" className="card overflow-hidden shadow-lift lg:sticky lg:top-24">
          <div className="bg-grad-night relative overflow-hidden px-6 py-5 text-white">
            <div className="bg-grad-brand absolute -top-16 -right-10 h-40 w-40 rounded-full opacity-30 blur-2xl" aria-hidden="true" />
            <p className="relative text-xs text-white/70">Giá mỗi người, từ</p>
            <p className="relative">
              <b className="text-3xl font-extrabold">{vnd(tour.basePrice)}</b>
            </p>
            <span className="chip glass-dark relative mt-2">Cọc {DEPOSIT_PERCENT}% để giữ chỗ</span>
          </div>
          <div className="p-6 pt-1">
            {tour.departures.length === 0 ? (
              <p className="mt-6 text-sm text-muted">Chưa có lịch mới. Quay lại sau hoặc xem tour khác.</p>
            ) : (
              <BookingForm
                departures={tour.departures.map((d) => ({ id: d.id, date: d.date, price: d.price, left: d.left }))}
                defaultContact={contact}
              />
            )}
          </div>
        </aside>
      </div>
      {/* Room for the sticky bar so it never covers the end of the page */}
      <div className="h-20 lg:hidden" aria-hidden="true" />
      <StickyBookingBar price={tour.basePrice} targetId="dat-cho" soldOut={!tour.departures.some((d) => d.left > 0)} />
    </>
  );
}
