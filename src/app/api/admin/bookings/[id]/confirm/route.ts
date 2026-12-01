import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { api } from "@/lib/api";
import { confirmDeposit } from "@/lib/services/bookings";

// POST /api/admin/bookings/:id/confirm: deposit received, booking confirmed
export const POST = api(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const booking = await confirmDeposit((await ctx.params).id);
  return NextResponse.json({ booking });
});
