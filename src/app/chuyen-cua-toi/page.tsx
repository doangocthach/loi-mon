import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { BookingCard } from "@/components/BookingCard";
import { getCurrentUser } from "@/lib/current-user";
import { vnd } from "@/lib/format";
import { listMyBookings, type BookingView } from "@/lib/services/bookings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Chuyến của tôi" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function MyTripsPage({ searchParams }: { searchParams: SP }) {
  const { moi } = await searchParams;
  const user = await getCurrentUser();
  const bookings = await listMyBookings(user.id);
  const fresh = typeof moi === "string" ? bookings.find((b) => b.code === moi) : undefined;

  const groups: { title: string; items: BookingView[] }[] = [
    { title: "Sắp đi", items: bookings.filter((b) => b.status !== "cancelled" && !b.departed) },
    { title: "Đã đi", items: bookings.filter((b) => b.status !== "cancelled" && b.departed) },
    { title: "Đã hủy", items: bookings.filter((b) => b.status === "cancelled") },
  ];

  return (
    <div className="pt-10">
      <h1 className="text-[clamp(2rem,5vw,3rem)]">Chuyến của tôi</h1>

      {fresh && fresh.status === "pending_deposit" && (
        <div role="status" className="mt-6 flex gap-3 rounded-3xl bg-green-soft p-5 text-green-ink">
          <CircleCheck className="mt-0.5 h-6 w-6 shrink-0 text-green-deep" aria-hidden="true" />
          <div>
            <p className="font-semibold">Đã giữ {fresh.quantity} chỗ cho {fresh.tour.title}.</p>
            <p className="mt-1 text-sm">
              Mã đặt chỗ {fresh.code}. Chỗ được giữ đến khi Lối Mòn nhận cọc {vnd(fresh.deposit)}; chúng tôi sẽ gọi số{" "}
              {fresh.contactPhone} để hướng dẫn.
            </p>
          </div>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-surface p-8">
          <p className="text-muted">Bạn chưa đặt chuyến nào.</p>
          <Link href="/#tours" className="mt-4 inline-flex rounded-full bg-green px-6 py-3 font-semibold text-green-ink hover:brightness-95">
            Xem tour sắp đi
          </Link>
        </div>
      ) : (
        groups
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <section key={g.title} className="mt-10">
              <h2 className="mb-4 text-xl">{g.title}</h2>
              <div className="space-y-4">
                {g.items.map((b) => (
                  <BookingCard key={b.id} booking={b} highlight={b.code === fresh?.code} />
                ))}
              </div>
            </section>
          ))
      )}
    </div>
  );
}
