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
      <p className="eyebrow">Đặt chỗ của bạn</p>
      <h1 className="mt-2 text-[clamp(2rem,5vw,3rem)]">Chuyến của tôi</h1>

      {fresh && fresh.status === "pending_deposit" && (
        <div role="status" className="bg-grad-brand mt-6 flex gap-3 rounded-[1.25rem] p-5 text-green-ink shadow-glow">
          <CircleCheck className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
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
        <div className="card mt-8 p-8">
          <p className="text-muted">Bạn chưa đặt chuyến nào.</p>
          <Link href="/#tours" className="btn btn-primary mt-4">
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
