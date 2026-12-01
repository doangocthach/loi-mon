import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { getProfile } from "@/lib/services/achievements";

// GET /api/me/achievements: every achievement, earned (with date and verified flag) or not (with progress)
export const GET = api(async () => {
  const { achievements } = await getProfile((await getCurrentUser()).id);
  return NextResponse.json({ achievements });
});
