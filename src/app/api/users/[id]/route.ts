import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { getProfile } from "@/lib/services/achievements";
import { getPublicProfile } from "@/lib/services/users";

// GET /api/users/:id → { profile, stats, achievements } (earned achievements only for other people)
export const GET = api(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const profile = await getPublicProfile(me.id, (await ctx.params).id);
  const { stats, achievements } = await getProfile(profile.id);
  return NextResponse.json({
    profile,
    stats,
    achievements: profile.isMe ? achievements : achievements.filter((a) => a.earnedAt),
  });
});
