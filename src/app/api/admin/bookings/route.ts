import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { api } from "@/lib/api";
import { countBookingsByStatus, listAllBookings } from "@/lib/services/bookings";
import { BOOKING_STATUSES, type BookingStatusValue } from "@/lib/types";

// GET /api/admin/bookings?status=pending_deposit|confirmed|cancelled
export const GET = api(async (req) => {
  await requireAdmin();
  const s = new URL(req.url).searchParams.get("status");
  const status = BOOKING_STATUSES.includes(s as BookingStatusValue) ? (s as BookingStatusValue) : null;
  const [bookings, counts] = await Promise.all([listAllBookings(status), countBookingsByStatus()]);
  return NextResponse.json({ bookings, counts });
});
