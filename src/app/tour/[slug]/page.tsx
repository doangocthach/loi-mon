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
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl">Nhật ký từ tour này</h2>
              <Link href={`/nhat-ky?tour=${tour.slug}#viet`} className="text-sm font-medium text-green-deep hover:underline">
                Viết về chuyến này
              </Link>
            </div>
            {journal.posts.length === 0 ? (
              <p className="rounded-3xl bg-surface p-6 text-muted">Chưa ai viết về tour này.</p>
            ) : (
              <div className="space-y-8">
                {journal.posts.map((p) => (
                  <PostCard key={p.id} post={p} showTour={false} />
                ))}
              </div>
            )}
          </section>
        </article>

        <aside
          id="dat-cho"
          aria-label="Đặt chỗ"
          className="rounded-3xl border border-line p-6 shadow-[0_12px_40px_-16px_rgba(14,26,19,.18)] lg:sticky lg:top-24"
        >
          <p>
            <b className="text-2xl font-bold">{vnd(tour.basePrice)}</b>
            <span className="text-muted"> / người</span>
          </p>
          <p className="mt-1 text-sm text-muted">Cọc {DEPOSIT_PERCENT}% để giữ chỗ.</p>
          {tour.departures.length === 0 ? (
            <p className="mt-6 text-sm text-muted">Chưa có lịch mới. Quay lại sau hoặc xem tour khác.</p>
          ) : (
            <BookingForm
              departures={tour.departures.map((d) => ({ id: d.id, date: d.date, price: d.price, left: d.left }))}
              defaultContact={contact}
            />
          )}
        </aside>
      </div>
      {/* Room for the sticky bar so it never covers the end of the page */}
      <div className="h-20 lg:hidden" aria-hidden="true" />
      <StickyBookingBar price={tour.basePrice} targetId="dat-cho" soldOut={!tour.departures.some((d) => d.left > 0)} />
    </>
  );
}
