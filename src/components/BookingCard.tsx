import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Users } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { BookingStatusBadge } from "@/components/BookingStatusBadge";
import { formatDate, vnd } from "@/lib/format";
import type { BookingView } from "@/lib/services/bookings";

/** One booking as the traveller sees it, with what to do next. */
export function BookingCard({ booking: b, highlight = false }: { booking: BookingView; highlight?: boolean }) {
  return (
    <article
      id={b.code}
      className={`flex flex-col gap-5 rounded-3xl border p-4 sm:flex-row sm:p-5 ${highlight ? "border-green-deep" : "border-line"}`}
    >
      <Link href={`/tour/${b.tour.slug}`} className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-surface sm:w-44">
        {b.tour.cover && <Image src={b.tour.cover.url} alt={b.tour.cover.alt} fill sizes="(min-width: 640px) 176px, 100vw" className="object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-lg">
              <Link href={`/tour/${b.tour.slug}`} className="hover:text-green-deep">
                {b.tour.title}
              </Link>
            </h3>
            <p className="text-sm text-muted">{b.tour.region}</p>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Ngày khởi hành</dt>
            <CalendarDays className="h-4 w-4 text-orange" aria-hidden="true" />
            <dd>{formatDate(b.date)}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Số người</dt>
            <Users className="h-4 w-4 text-orange" aria-hidden="true" />
            <dd>{b.quantity} người</dd>
          </div>
          <div>
            <dt className="inline text-muted">Mã </dt>
            <dd className="inline font-semibold tracking-wide">{b.code}</dd>
          </div>
          <div>
            <dt className="inline text-muted">Tổng </dt>
            <dd className="inline font-semibold">{vnd(b.total)}</dd>
          </div>
        </dl>

        {b.status === "pending_deposit" && (
          <p className="mt-4 rounded-2xl bg-orange-soft px-4 py-3 text-sm text-orange-ink">
            Chuyển cọc <b>{vnd(b.deposit)}</b>, ghi mã <b>{b.code}</b> trong nội dung chuyển khoản. Lối Mòn sẽ gọi số{" "}
            {b.contactPhone} để hướng dẫn và xác nhận khi nhận được cọc.
          </p>
        )}
        {b.status === "confirmed" && !b.departed && (
          <p className="mt-4 text-sm text-green-deep">
            Đã nhận cọc {vnd(b.deposit)}. Còn {vnd(b.total - b.deposit)} trả đơn vị tổ chức khi đi.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {b.status === "confirmed" && b.departed && (
            <Link
              href={`/nhat-ky?tour=${b.tour.slug}#viet`}
              className="rounded-full bg-green px-4 py-2 text-sm font-semibold text-green-ink hover:brightness-95"
            >
              Viết nhật ký chuyến này
            </Link>
          )}
          {b.canCancel && (
            <ActionButton
              endpoint={`/api/bookings/${b.id}/cancel`}
              label="Hủy chuyến"
              question={b.status === "confirmed" ? "Hủy chuyến đã cọc? Liên hệ đơn vị tổ chức về tiền cọc." : "Hủy chuyến này?"}
              confirmLabel="Hủy chuyến"
            />
          )}
        </div>
      </div>
    </article>
  );
}
