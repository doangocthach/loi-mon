import { describe, expect, it } from "vitest";
import { firstTenKTemplate, summitReadyTemplate } from "@/lib/program-templates";
import {
  cloneWeek,
  describeSteps,
  emptyWeek,
  LIMITS,
  newSession,
  parseDraft,
  parseStructure,
  ProgramInputError,
  programStats,
  segments,
  sessionLoad,
  sessionMinutes,
  type Session,
  type Step,
} from "@/lib/programs";

const intervals: Step = { id: "i", kind: "interval", minutes: 3, zone: 4, reps: 5, restMinutes: 2, restZone: 1 };

describe("segments and minutes", () => {
  it("expands intervals without a rest after the last rep", () => {
    const segs = segments([intervals]);
    expect(segs).toHaveLength(9); // 5 work + 4 rest
    expect(segs.reduce((n, s) => n + s.minutes, 0)).toBe(5 * 3 + 4 * 2);
  });

  it("sums steps, or uses minutes for sessions without steps", () => {
    const run: Session = { ...newSession("interval") };
    expect(sessionMinutes(run)).toBe(12 + 5 * 3 + 4 * 2 + 8);
    expect(sessionMinutes({ ...newSession("strength"), minutes: 35 })).toBe(35);
  });

  it("weights load by zone and gives rest days none", () => {
    expect(sessionLoad({ ...newSession("easy"), steps: [{ id: "a", kind: "steady", minutes: 40, zone: 2 }] })).toBe(80);
    expect(sessionLoad(newSession("rest"))).toBe(0);
  });

  it("describes a session in words", () => {
    expect(describeSteps([{ id: "w", kind: "warmup", minutes: 10, zone: 2 }, intervals])).toBe("Khởi động 10' nhẹ, 5 × (3' nặng / 2' rất nhẹ)");
  });
});

describe("parseStructure", () => {
  it("drops unknown fields, clamps numbers and always has seven days", () => {
    const parsed = parseStructure({
      weeks: [
        {
          id: "w1",
          focus: "x".repeat(100),
          hacked: true,
          days: [[{ id: "s1", type: "interval", title: "", steps: [{ kind: "interval", minutes: 9999, zone: 9, reps: 500 }], evil: "<script>" }]],
        },
      ],
    });
    const w = parsed.weeks[0];
    expect(w.days).toHaveLength(7);
    expect(w.focus).toHaveLength(LIMITS.focus);
    expect(w).not.toHaveProperty("hacked");
    const s = w.days[0][0];
    expect(s).not.toHaveProperty("evil");
    expect(s.title).toBe("Biến tốc");
    expect(s.steps[0]).toMatchObject({ minutes: LIMITS.minutes, zone: 2, reps: LIMITS.reps });
  });

  it("removes steps from session types that don't use them", () => {
    const parsed = parseStructure({ weeks: [{ days: [[{ type: "strength", minutes: 40, steps: [{ kind: "steady", minutes: 10, zone: 2 }] }]] }] });
    expect(parsed.weeks[0].days[0][0].steps).toEqual([]);
  });

  it("caps sessions per day and rejects empty or oversized programs", () => {
    const day = Array.from({ length: 6 }, () => ({ type: "easy" }));
    expect(parseStructure({ weeks: [{ days: [day] }] }).weeks[0].days[0]).toHaveLength(LIMITS.perDay);
    expect(() => parseStructure({ weeks: [] })).toThrow(ProgramInputError);
    expect(() => parseStructure({ weeks: Array.from({ length: LIMITS.weeks + 1 }, () => ({})) })).toThrow(ProgramInputError);
    expect(() => parseStructure(null)).toThrow(ProgramInputError);
  });
});

describe("parseDraft", () => {
  it("needs a title and rounds the price to 1.000 đ", () => {
    const base = { structure: { weeks: [emptyWeek()] } };
    expect(() => parseDraft({ ...base, title: "ab" })).toThrow("Đặt tên giáo án");
    expect(parseDraft({ ...base, title: "Giáo án", priceVnd: 199_499, sport: "golf", theme: "neon" })).toMatchObject({
      priceVnd: 199_000,
      sport: "running",
      theme: "brand",
      level: 1,
    });
  });

  it.each([
    ["summit-ready", summitReadyTemplate],
    ["first 10K", firstTenKTemplate],
  ])("accepts the %s template unchanged", (_name, make) => {
    const d = make();
    const parsed = parseDraft({ ...d });
    expect(parsed.structure).toEqual(JSON.parse(JSON.stringify(d.structure)));
    expect(programStats(parsed.structure).weeks).toBe(d.structure.weeks.length);
  });
});

describe("cloneWeek", () => {
  it("copies sessions with fresh ids", () => {
    const w = summitReadyTemplate().structure.weeks[0];
    const c = cloneWeek(w);
    const ids = (x: typeof w) => x.days.flat().map((s) => s.id);
    expect(c.days.flat().map((s) => s.title)).toEqual(w.days.flat().map((s) => s.title));
    expect(ids(c).some((id) => ids(w).includes(id))).toBe(false);
  });
});
