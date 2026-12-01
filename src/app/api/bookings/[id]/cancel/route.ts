import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { cancelBooking } from "@/lib/services/bookings";

// POST /api/bookings/:id/cancel: cancel one of your bookings and release its seats
export const POST = api(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  const user = await getCurrentUser();
  const booking = await cancelBooking(user.id, (await ctx.params).id);
  return NextResponse.json({ booking });
});
