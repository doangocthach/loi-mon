import { BOOKING_STATUS_LABEL, type BookingStatusValue } from "@/lib/types";

const STYLE: Record<BookingStatusValue, string> = {
  pending_deposit: "bg-orange-soft text-orange-deep",
  confirmed: "bg-green-soft text-green-deep",
  cancelled: "bg-surface text-muted",
};

export function BookingStatusBadge({ status }: { status: BookingStatusValue }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STYLE[status]}`}>
      {BOOKING_STATUS_LABEL[status]}
    </span>
  );
}
