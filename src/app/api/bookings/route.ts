import { NextResponse } from "next/server";
import { api, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { createBooking, listMyBookings } from "@/lib/services/bookings";

// GET /api/bookings: the current user's bookings, newest first
export const GET = api(async () => {
  const user = await getCurrentUser();
  return NextResponse.json({ bookings: await listMyBookings(user.id) });
});

// POST /api/bookings { inventoryId, quantity, contactName, contactPhone }
export const POST = api(async (req) => {
  const user = await getCurrentUser();
  const booking = await createBooking(user.id, await readJson(req));
  return NextResponse.json({ booking }, { status: 201 });
});
