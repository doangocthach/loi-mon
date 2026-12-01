// Achievement rules, evaluated over a user's posts. Pure functions: no database, easy to test.
// Rule shapes (Achievement.rule JSON) are AchievementRule in src/lib/types.ts.
import type { AchievementRule } from "@/lib/types";

/** One post, reduced to what rules look at. */
export type Evidence = {
  postId: string;
  bookingId: string | null;
  /** Tied to a confirmed booking for a tour at the same place (see isVerifiedPost). */
  verified: boolean;
  /** Place slug, if the post is about a place. */
  place: string | null;
  hasTrack: boolean;
  /** The track came within the summit radius of `place`. */
  summit: boolean;
  distanceKm: number;
  elevationGain: number;
  /** Month 1–12 in Vietnam time, from when the hike started (post date as a fallback). */
  month: number;
  /** When the trip happened, for picking the earliest qualifying post. */
  at: Date;
};

export type RuleResult = {
  met: boolean;
  /** For rules with a count or total, how far along the user is. */
  progress: { current: number; target: number } | null;
  /** Posts that satisfy a single-post rule, earliest first; empty for totals and sets. */
  witnesses: Evidence[];
};

/** A post counts as verified when it is tied to a confirmed booking for a tour at the post's place. */
export function isVerifiedPost(p: {
  placeId: string | null;
  booking: { status: string; items: { inventory: { listing: { placeId: string } } }[] } | null;
}) {
  return Boolean(
    p.placeId && p.booking?.status === "confirmed" && p.booking.items.some((i) => i.inventory.listing.placeId === p.placeId),
  );
}

const VN_MONTH = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ho_Chi_Minh", month: "numeric" });
export const monthInVietnam = (d: Date) => Number(VN_MONTH.format(d));

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string");
const isMonths = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((m) => Number.isInteger(m) && m >= 1 && m <= 12);

/** Validates rule JSON from the database. Returns null for shapes this code doesn't know. */
export function parseAchievementRule(raw: unknown): AchievementRule | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== "object") return null;
  switch (r.kind) {
    case "peak":
      return typeof r.place === "string" ? { kind: "peak", place: r.place } : null;
    case "collection":
      return isStrings(r.places) && r.places.length > 0 ? { kind: "collection", places: r.places } : null;
    case "cumulative":
      return (r.metric === "elevationGain" || r.metric === "distanceKm") && typeof r.target === "number" && r.target > 0
        ? { kind: "cumulative", metric: r.metric, target: r.target }
        : null;
    case "season":
      return (r.place === null || typeof r.place === "string") && isMonths(r.months) && r.months.length > 0
        ? { kind: "season", place: r.place, months: r.months }
        : null;
    case "milestone":
      if (r.event === "first_summit" || r.event === "first_verified") return { kind: "milestone", event: r.event };
      if (r.event === "posts" && Number.isInteger(r.count) && (r.count as number) > 0) {
        return { kind: "milestone", event: "posts", count: r.count as number };
      }
      return null;
    default:
      return null;
  }
}

const byDate = (a: Evidence, b: Evidence) => a.at.getTime() - b.at.getTime();
const single = (witnesses: Evidence[]): RuleResult => ({
  met: witnesses.length > 0,
  progress: null,
  witnesses: [...witnesses].sort(byDate),
});

export function evaluateRule(rule: AchievementRule, evidence: Evidence[]): RuleResult {
  switch (rule.kind) {
    case "peak":
      return single(evidence.filter((e) => e.summit && e.place === rule.place));

    case "collection": {
      const reached = new Set(evidence.filter((e) => e.summit && e.place).map((e) => e.place));
      const current = rule.places.filter((p) => reached.has(p)).length;
      return { met: current === rule.places.length, progress: { current, target: rule.places.length }, witnesses: [] };
    }

    case "cumulative": {
      const total = evidence.filter((e) => e.hasTrack).reduce((s, e) => s + e[rule.metric], 0);
      const current = rule.metric === "distanceKm" ? Math.round(total * 10) / 10 : Math.round(total);
      return { met: total >= rule.target, progress: { current, target: rule.target }, witnesses: [] };
    }

    case "season":
      return single(
        evidence.filter((e) => e.summit && rule.months.includes(e.month) && (rule.place === null || e.place === rule.place)),
      );

    case "milestone":
      if (rule.event === "first_summit") return single(evidence.filter((e) => e.summit));
      if (rule.event === "first_verified") return single(evidence.filter((e) => e.verified && e.hasTrack));
      return {
        met: evidence.length >= (rule.count ?? 1),
        progress: { current: Math.min(evidence.length, rule.count ?? 1), target: rule.count ?? 1 },
        witnesses: [],
      };
  }
}

export type Outcome = {
  met: boolean;
  /** Still met when only verified posts count. */
  verified: boolean;
  progress: RuleResult["progress"];
  /** The post (and its booking) credited with a single-post achievement. */
  postId: string | null;
  bookingId: string | null;
  /** When that post's trip happened; null for totals and sets, which count from when they were reached. */
  at: Date | null;
};

export function evaluate(rule: AchievementRule, evidence: Evidence[]): Outcome {
  const all = evaluateRule(rule, evidence);
  const onlyVerified = evaluateRule(rule, evidence.filter((e) => e.verified));
  const verified = all.met && onlyVerified.met;
  const witness = (verified ? onlyVerified.witnesses[0] : all.witnesses[0]) ?? null;
  return {
    met: all.met,
    verified,
    progress: all.progress,
    postId: all.met ? (witness?.postId ?? null) : null,
    bookingId: all.met && verified ? (witness?.bookingId ?? null) : null,
    at: all.met ? (witness?.at ?? null) : null,
  };
}
