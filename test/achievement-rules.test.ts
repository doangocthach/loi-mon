import { describe, expect, it } from "vitest";
import { evaluate, evaluateRule, isVerifiedPost, monthInVietnam, parseAchievementRule, type Evidence } from "@/lib/achievement-rules";
import type { AchievementRule } from "@/lib/types";

let n = 0;
const post = (o: Partial<Evidence> = {}): Evidence => ({
  postId: `p${++n}`,
  bookingId: null,
  verified: false,
  place: null,
  hasTrack: true,
  summit: false,
  distanceKm: 0,
  elevationGain: 0,
  month: 6,
  at: new Date("2026-06-01T00:00:00Z"),
  ...o,
});
const summitOf = (place: string, o: Partial<Evidence> = {}) => post({ place, summit: true, ...o });

describe("peak", () => {
  const rule: AchievementRule = { kind: "peak", place: "lao-than" };
  it("needs a summit at that place", () => {
    expect(evaluateRule(rule, [summitOf("lao-than")]).met).toBe(true);
    expect(evaluateRule(rule, [summitOf("samu")]).met).toBe(false);
    expect(evaluateRule(rule, [post({ place: "lao-than", summit: false })]).met).toBe(false);
  });
});

describe("collection", () => {
  const rule: AchievementRule = { kind: "collection", places: ["a", "b", "c"] };
  it("tracks how many places are done", () => {
    const r = evaluateRule(rule, [summitOf("a"), summitOf("a"), summitOf("c")]);
    expect(r).toMatchObject({ met: false, progress: { current: 2, target: 3 } });
    expect(evaluateRule(rule, [summitOf("a"), summitOf("b"), summitOf("c")]).met).toBe(true);
  });
});

describe("cumulative", () => {
  it("adds up tracks and is met at exactly the target", () => {
    const rule: AchievementRule = { kind: "cumulative", metric: "elevationGain", target: 1000 };
    expect(evaluateRule(rule, [post({ elevationGain: 600 }), post({ elevationGain: 399 })])).toMatchObject({
      met: false,
      progress: { current: 999, target: 1000 },
    });
    expect(evaluateRule(rule, [post({ elevationGain: 600 }), post({ elevationGain: 400 })]).met).toBe(true);
  });

  it("ignores posts without a track and rounds km to one decimal", () => {
    const rule: AchievementRule = { kind: "cumulative", metric: "distanceKm", target: 100 };
    const r = evaluateRule(rule, [post({ distanceKm: 10.04 }), post({ distanceKm: 5.01 }), post({ hasTrack: false, distanceKm: 50 })]);
    expect(r.progress).toEqual({ current: 15.1, target: 100 });
  });
});

describe("season", () => {
  it("needs a summit in one of the months, at any peak when place is null", () => {
    const rule: AchievementRule = { kind: "season", place: null, months: [12, 1, 2] };
    expect(evaluateRule(rule, [summitOf("samu", { month: 1 })]).met).toBe(true);
    expect(evaluateRule(rule, [summitOf("samu", { month: 3 })]).met).toBe(false);
    expect(evaluateRule(rule, [post({ month: 1 })]).met).toBe(false);
  });

  it("can be tied to one place", () => {
    const rule: AchievementRule = { kind: "season", place: "samu", months: [3] };
    expect(evaluateRule(rule, [summitOf("lao-than", { month: 3 })]).met).toBe(false);
    expect(evaluateRule(rule, [summitOf("samu", { month: 3 })]).met).toBe(true);
  });
});

describe("milestones", () => {
  it("first_summit and first_verified", () => {
    expect(evaluateRule({ kind: "milestone", event: "first_summit" }, [post()]).met).toBe(false);
    expect(evaluateRule({ kind: "milestone", event: "first_summit" }, [summitOf("a")]).met).toBe(true);
    expect(evaluateRule({ kind: "milestone", event: "first_verified" }, [post({ verified: true, hasTrack: false })]).met).toBe(false);
    expect(evaluateRule({ kind: "milestone", event: "first_verified" }, [post({ verified: true })]).met).toBe(true);
  });

  it("posts counts every post, with or without a track", () => {
    const rule: AchievementRule = { kind: "milestone", event: "posts", count: 3 };
    expect(evaluateRule(rule, [post(), post({ hasTrack: false })])).toMatchObject({ met: false, progress: { current: 2, target: 3 } });
    expect(evaluateRule(rule, [post(), post(), post({ hasTrack: false })]).met).toBe(true);
  });
});

describe("evaluate: verified", () => {
  const rule: AchievementRule = { kind: "peak", place: "lao-than" };

  it("is self-reported when no qualifying post is verified", () => {
    expect(evaluate(rule, [summitOf("lao-than")])).toMatchObject({ met: true, verified: false, bookingId: null });
  });

  it("credits the earliest verified post and its booking", () => {
    const early = summitOf("lao-than", { at: new Date("2026-01-01"), postId: "early" });
    const verified = summitOf("lao-than", { at: new Date("2026-02-01"), postId: "booked", verified: true, bookingId: "b1" });
    expect(evaluate(rule, [verified, early])).toMatchObject({ met: true, verified: true, postId: "booked", bookingId: "b1" });
    expect(evaluate(rule, [verified, early]).at).toEqual(new Date("2026-02-01"));
  });

  it("for totals, needs the verified posts alone to reach the target", () => {
    const total: AchievementRule = { kind: "cumulative", metric: "elevationGain", target: 1000 };
    const mixed = [post({ elevationGain: 600, verified: true }), post({ elevationGain: 600 })];
    expect(evaluate(total, mixed)).toMatchObject({ met: true, verified: false, postId: null, at: null });
  });
});

describe("isVerifiedPost", () => {
  const booking = (status: string, placeId: string) => ({ status, items: [{ inventory: { listing: { placeId } } }] });
  it("needs a confirmed booking for a tour at the same place", () => {
    expect(isVerifiedPost({ placeId: "p1", booking: booking("confirmed", "p1") })).toBe(true);
    expect(isVerifiedPost({ placeId: "p1", booking: booking("pending_deposit", "p1") })).toBe(false);
    expect(isVerifiedPost({ placeId: "p1", booking: booking("confirmed", "p2") })).toBe(false);
    expect(isVerifiedPost({ placeId: null, booking: booking("confirmed", "p1") })).toBe(false);
    expect(isVerifiedPost({ placeId: "p1", booking: null })).toBe(false);
  });
});

describe("parseAchievementRule", () => {
  it("accepts the shapes used in the seed", () => {
    expect(parseAchievementRule({ kind: "peak", place: "samu" })).toEqual({ kind: "peak", place: "samu" });
    expect(parseAchievementRule({ kind: "season", place: null, months: [3, 4] })).not.toBeNull();
    expect(parseAchievementRule({ kind: "milestone", event: "posts", count: 5 })).not.toBeNull();
  });

  it.each([
    null,
    "peak",
    { kind: "volcano" },
    { kind: "peak" },
    { kind: "collection", places: [] },
    { kind: "cumulative", metric: "steps", target: 10 },
    { kind: "season", place: null, months: [13] },
    { kind: "milestone", event: "posts", count: 0 },
  ])("rejects %j", (raw) => {
    expect(parseAchievementRule(raw)).toBeNull();
  });
});

describe("monthInVietnam", () => {
  it("uses Vietnam time (UTC+7) at month boundaries", () => {
    expect(monthInVietnam(new Date("2026-02-28T16:59:00Z"))).toBe(2); // 23:59 on 28 Feb in Hà Nội
    expect(monthInVietnam(new Date("2026-02-28T17:00:00Z"))).toBe(3); // 00:00 on 1 Mar in Hà Nội
  });
});
