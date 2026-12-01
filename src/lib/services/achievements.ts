import { evaluate, isVerifiedPost, monthInVietnam, parseAchievementRule, type Evidence, type Outcome } from "@/lib/achievement-rules";
import { db } from "@/lib/db";
import type { AchievementGroup } from "@/generated/prisma/client";

export type EarnedAchievement = { code: string; name: string };

const EVIDENCE_SELECT = {
  id: true,
  createdAt: true,
  placeId: true,
  bookingId: true,
  place: { select: { slug: true } },
  track: { select: { summitReached: true, distanceKm: true, elevationGain: true, startedAt: true } },
  booking: { select: { status: true, items: { select: { inventory: { select: { listing: { select: { placeId: true } } } } } } } },
} as const;

async function loadEvidence(userId: string): Promise<Evidence[]> {
  const posts = await db.post.findMany({ where: { userId }, select: EVIDENCE_SELECT });
  return posts.map((p) => {
    const at = p.track?.startedAt ?? p.createdAt;
    return {
      postId: p.id,
      bookingId: p.bookingId,
      verified: isVerifiedPost(p),
      place: p.place?.slug ?? null,
      hasTrack: p.track !== null,
      summit: Boolean(p.track?.summitReached && p.place),
      distanceKm: p.track?.distanceKm ?? 0,
      elevationGain: p.track?.elevationGain ?? 0,
      month: monthInVietnam(at),
      at,
    };
  });
}

async function loadAchievements() {
  const rows = await db.achievement.findMany({ orderBy: { order: "asc" } });
  return rows.flatMap((a) => {
    const rule = parseAchievementRule(a.rule);
    if (!rule) console.warn(`Achievement ${a.code} has an unknown rule shape; skipped.`);
    return rule ? [{ ...a, rule }] : [];
  });
}

/**
 * Recomputes the user's achievements from scratch and stores the difference: earns new ones,
 * drops ones no longer met (a post was deleted, a booking cancelled), and updates `verified`.
 * Running it twice gives the same result. Returns the achievements earned by this run.
 */
export async function evaluateAchievements(userId: string): Promise<EarnedAchievement[]> {
  const [achievements, evidence, existing] = await Promise.all([
    loadAchievements(),
    loadEvidence(userId),
    db.userAchievement.findMany({ where: { userId } }),
  ]);
  const have = new Map(existing.map((e) => [e.achievementId, e]));

  const toCreate: { achievementId: string; o: Outcome }[] = [];
  const toUpdate: { id: string; o: Outcome }[] = [];
  const keep = new Set<string>();
  for (const a of achievements) {
    const o = evaluate(a.rule, evidence);
    if (!o.met) continue;
    keep.add(a.id);
    const cur = have.get(a.id);
    if (!cur) toCreate.push({ achievementId: a.id, o });
    else if (cur.verified !== o.verified || cur.postId !== o.postId || cur.bookingId !== o.bookingId) toUpdate.push({ id: cur.id, o });
  }
  const toDelete = existing.filter((e) => !keep.has(e.achievementId)).map((e) => e.id);

  await db.$transaction([
    db.userAchievement.createMany({
      data: toCreate.map(({ achievementId, o }) => ({
        userId,
        achievementId,
        // Single-post achievements date from the trip itself; totals from when they were reached.
        earnedAt: o.at ?? new Date(),
        verified: o.verified,
        postId: o.postId,
        bookingId: o.bookingId,
      })),
      skipDuplicates: true, // a concurrent run may have just inserted the same row
    }),
    ...toUpdate.map(({ id, o }) =>
      db.userAchievement.update({ where: { id }, data: { verified: o.verified, postId: o.postId, bookingId: o.bookingId } }),
    ),
    db.userAchievement.deleteMany({ where: { id: { in: toDelete } } }),
  ]);

  const created = new Set(toCreate.map((c) => c.achievementId));
  return achievements.filter((a) => created.has(a.id)).map((a) => ({ code: a.code, name: a.name }));
}

/**
 * For callers whose own write already succeeded (a post saved, a deposit confirmed):
 * an achievement hiccup is logged instead of failing their request. The next evaluation repairs it.
 */
export async function syncAchievements(userId: string): Promise<EarnedAchievement[]> {
  try {
    return await evaluateAchievements(userId);
  } catch (e) {
    console.error(`Achievement evaluation failed for ${userId}`, e);
    return [];
  }
}

export const GROUP_LABEL: Record<AchievementGroup, string> = {
  peak: "Đỉnh núi",
  collection: "Bộ sưu tập",
  cumulative: "Tích lũy",
  season: "Theo mùa",
  milestone: "Cột mốc",
};

export type AchievementView = {
  code: string;
  name: string;
  description: string;
  group: AchievementGroup;
  icon: string;
  earnedAt: Date | null;
  verified: boolean;
  progress: { current: number; target: number } | null;
  /** How the progress is counted, for display: "m", "km", "đỉnh", "nhật ký". */
  unit: string | null;
};

export type ProfileStats = { peaks: number; distanceKm: number; elevationGain: number; posts: number; trips: number };

/** Everything the profile page shows: stats, and every achievement with earned state or progress. */
export async function getProfile(userId: string) {
  const [user, achievements, evidence, earned, trips] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, createdAt: true } }),
    loadAchievements(),
    loadEvidence(userId),
    db.userAchievement.findMany({ where: { userId } }),
    db.booking.count({ where: { userId, status: "confirmed" } }),
  ]);
  const earnedBy = new Map(earned.map((e) => [e.achievementId, e]));
  const tracked = evidence.filter((e) => e.hasTrack);

  const stats: ProfileStats = {
    peaks: new Set(evidence.filter((e) => e.summit).map((e) => e.place)).size,
    distanceKm: Math.round(tracked.reduce((s, e) => s + e.distanceKm, 0) * 10) / 10,
    elevationGain: tracked.reduce((s, e) => s + e.elevationGain, 0),
    posts: evidence.length,
    trips,
  };

  const list: AchievementView[] = achievements.map((a) => {
    const got = earnedBy.get(a.id);
    const r = a.rule;
    const unit =
      r.kind === "cumulative" ? (r.metric === "distanceKm" ? "km" : "m") : r.kind === "collection" ? "đỉnh" : r.kind === "milestone" && r.event === "posts" ? "nhật ký" : null;
    return {
      code: a.code,
      name: a.name,
      description: a.description,
      group: a.group,
      icon: a.icon,
      earnedAt: got?.earnedAt ?? null,
      verified: got?.verified ?? false,
      progress: evaluate(r, evidence).progress,
      unit,
    };
  });

  return { user, stats, achievements: list };
}

export type Profile = Awaited<ReturnType<typeof getProfile>>;
