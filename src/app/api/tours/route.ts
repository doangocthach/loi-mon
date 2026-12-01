import { NextResponse, type NextRequest } from "next/server";
import { listTours, parseDifficulty, parseSort } from "@/lib/services/listings";

// GET /api/tours?difficulty=1|2|3&sort=suggested|price|altitude|distance
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const tours = await listTours({ difficulty: parseDifficulty(q.get("difficulty")), sort: parseSort(q.get("sort")) });
  return NextResponse.json({ tours });
}
