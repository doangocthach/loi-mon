import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { AdminLogin } from "@/components/AdminLogin";
import { BookingStatusBadge } from "@/components/BookingStatusBadge";
import { adminConfigured, isAdmin } from "@/lib/admin";
import { formatShortDate, vnd } from "@/lib/format";
import { countBookingsByStatus, listAllBookings, type BookingView } from "@/lib/services/bookings";
import { BOOKING_STATUS_LABEL, BOOKING_STATUSES, type BookingStatusValue } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quản lý đặt chỗ", robots: { index: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

function ConfirmButton({ b }: { b: BookingView }) {
  if (b.status !== "pending_deposit") return null;
  return (
    <ActionButton
      endpoint={`/api/admin/bookings/${b.id}/confirm`}
      label="Đã nhận cọc"
      question={`Đã nhận ${vnd(b.deposit)} từ ${b.contactName}?`}
      confirmLabel="Xác nhận"
      tone="primary"
    />
  );
}

export default async function AdminPage({ searchParams }: { searchParams: SP }) {
  if (!adminConfigured()) {
    return (
      <div className="py-16">
        <h1 className="text-[clamp(2rem,5vw,3rem)]">Quản lý đặt chỗ</h1>
        <p className="mt-3 text-muted">Trang quản trị chưa bật. Đặt biến môi trường ADMIN_KEY rồi khởi động lại.</p>
      </div>
    );
  }
  if (!(await isAdmin())) {
    return (
      <div className="py-16">
        <h1 className="text-[clamp(2rem,5vw,3rem)]">Quản lý đặt chỗ</h1>
        <AdminLogin />
      </div>
    );
  }

  const s = (await searchParams).status;
  const status = BOOKING_STATUSES.includes(s as BookingStatusValue) ? (s as BookingStatusValue) : null;
  const [bookings, counts] = await Promise.all([listAllBookings(status), countBookingsByStatus()]);
  const all = counts.pending_deposit + counts.confirmed + counts.cancelled;
  const tabs: [BookingStatusValue | null, string, number][] = [
    [null, "Tất cả", all],
    ...BOOKING_STATUSES.map((st) => [st, BOOKING_STATUS_LABEL[st], counts[st]] as [BookingStatusValue, string, number]),
  ];

  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[clamp(2rem,5vw,3rem)]">Quản lý đặt chỗ</h1>
        <ActionButton endpoint="/api/admin/session" method="DELETE" label="Đăng xuất" tone="quiet" />
      </div>

      <nav aria-label="Lọc theo trạng thái" className="mt-6 flex flex-wrap gap-2">
        {tabs.map(([st, label, n]) => {
          const active = status === st;
          return (
            <Link
              key={st ?? "all"}
              href={st ? `/admin?status=${st}` : "/admin"}
              aria-current={active ? "true" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium ${active ? "bg-green text-green-ink" : "bg-surface hover:bg-green-soft"}`}
            >
              {label} <span className={active ? "" : "text-muted"}>{n}</span>
            </Link>
          );
        })}
      </nav>

      {bookings.length === 0 ? (
        <p className="mt-8 rounded-3xl bg-surface p-8 text-muted">Không có booking nào ở mục này.</p>
      ) : (
        <>
          {/* Wide screens: one row per booking */}
          <div className="mt-6 hidden overflow-x-auto rounded-3xl border border-line md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface text-muted">
                <tr>
                  {["Mã", "Tour", "Ngày đi", "Khách", "Tiền", "Trạng thái", ""].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-t border-line align-top">
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{b.code}</td>
                    <td className="px-4 py-3">
                      <Link href={`/tour/${b.tour.slug}`} className="hover:text-green-deep">
                        {b.tour.title}
                      </Link>
                      <p className="text-muted">{b.quantity} người</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatShortDate(b.date)}</td>
                    <td className="px-4 py-3">
                      {b.contactName}
                      <p className="text-muted">
                        <a href={`tel:${b.contactPhone}`} className="hover:text-ink">
                          {b.contactPhone}
                        </a>
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {vnd(b.total)}
                      <p className="text-muted">Cọc {vnd(b.deposit)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <BookingStatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3">
                      <ConfirmButton b={b} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones: one card per booking */}
          <ul className="mt-6 space-y-3 md:hidden">
            {bookings.map((b) => (
              <li key={b.id} className="rounded-3xl border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{b.tour.title}</p>
                    <p className="text-sm text-muted">
                      {b.code}, {formatShortDate(b.date)}, {b.quantity} người
                    </p>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </div>
                <p className="mt-3 text-sm">
                  {b.contactName},{" "}
                  <a href={`tel:${b.contactPhone}`} className="font-medium text-green-deep">
                    {b.contactPhone}
                  </a>
                </p>
                <p className="mt-1 text-sm">
                  {vnd(b.total)}, cọc {vnd(b.deposit)}
                </p>
                <div className="mt-3">
                  <ConfirmButton b={b} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
