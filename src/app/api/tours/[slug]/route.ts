import { NextResponse } from "next/server";
import { getTour } from "@/lib/services/listings";

// GET /api/tours/:slug
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const tour = await getTour(slug);
  if (!tour) return NextResponse.json({ error: "Không tìm thấy tour này." }, { status: 404 });
  return NextResponse.json({ tour });
}
