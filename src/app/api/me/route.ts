import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { getProfile } from "@/lib/services/achievements";

// GET /api/me: the current user with trip stats
export const GET = api(async () => {
  const { user, stats } = await getProfile((await getCurrentUser()).id);
  return NextResponse.json({ user, stats });
});
