// Training programs ("giáo án"): shapes, the session catalogue, validation and maths.
// Pure module with no database or Node imports: the drag-and-drop builder uses it in the browser.

export const SPORTS = ["running", "trail", "trekking", "strength", "other"] as const;
export type Sport = (typeof SPORTS)[number];
export const SPORT_LABEL: Record<Sport, string> = {
  running: "Chạy bộ",
  trail: "Chạy trail",
  trekking: "Trekking",
  strength: "Sức mạnh",
  other: "Khác",
};

export const THEMES = ["brand", "sun", "night"] as const;
export type Theme = (typeof THEMES)[number];

export type Zone = 1 | 2 | 3 | 4 | 5;
export const ZONE_LABEL: Record<Zone, string> = { 1: "Rất nhẹ", 2: "Nhẹ", 3: "Vừa", 4: "Nặng", 5: "Tối đa" };

/** One block of a session. An interval block repeats `reps` × (minutes at zone, restMinutes at restZone). */
export type Step = {
  id: string;
  kind: "warmup" | "steady" | "interval" | "cooldown";
  minutes: number;
  zone: Zone;
  reps?: number;
  restMinutes?: number;
  restZone?: Zone;
  label?: string;
};
export const STEP_LABEL: Record<Step["kind"], string> = {
  warmup: "Khởi động",
  steady: "Tập đều",
  interval: "Biến tốc",
  cooldown: "Thả lỏng",
};

export const SESSION_TYPES = ["easy", "long", "interval", "hill", "hike", "strength", "mobility", "rest"] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

export type Session = {
  id: string;
  type: SessionType;
  title: string;
  /** Used when the session has no steps (strength, mobility, rest). */
  minutes: number;
  distanceKm?: number;
  notes?: string;
  steps: Step[];
};

export type Week = { id: string; focus: string; days: Session[][] };
export type ProgramStructure = { weeks: Week[] };

export type ProgramDraft = {
  title: string;
  summary: string;
  sport: Sport;
  level: 1 | 2 | 3;
  priceVnd: number;
  theme: Theme;
  structure: ProgramStructure;
};

export const DAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
export const DAY_NAMES = ["Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy", "Chủ nhật"] as const;

export const LIMITS = { weeks: 52, perDay: 3, steps: 20, minutes: 600, reps: 50, title: 80, summary: 400, notes: 600, label: 40, focus: 40 };

/** Random id for weeks, sessions and steps. Uses crypto.randomUUID where available. */
export function uid() {
  const c = globalThis.crypto;
  return c?.randomUUID ? c.randomUUID().slice(0, 12) : Math.random().toString(36).slice(2, 14);
}

type TypeInfo = { label: string; hint: string; tone: string; defaultSteps: () => Omit<Step, "id">[]; defaultMinutes: number };

/** Session catalogue. `tone` picks the card colour in the builder (see SessionIcon / TONE classes). */
export const SESSION_INFO: Record<SessionType, TypeInfo> = {
  easy: {
    label: "Chạy nhẹ",
    hint: "Xây nền, nói chuyện được",
    tone: "green",
    defaultMinutes: 40,
    defaultSteps: () => [{ kind: "steady", minutes: 40, zone: 2 }],
  },
  long: {
    label: "Chạy dài",
    hint: "Sức bền, chậm và đều",
    tone: "teal",
    defaultMinutes: 80,
    defaultSteps: () => [
      { kind: "warmup", minutes: 10, zone: 1 },
      { kind: "steady", minutes: 70, zone: 2 },
    ],
  },
  interval: {
    label: "Biến tốc",
    hint: "Nhanh – nghỉ – lặp lại",
    tone: "orange",
    defaultMinutes: 45,
    defaultSteps: () => [
      { kind: "warmup", minutes: 12, zone: 2 },
      { kind: "interval", minutes: 3, zone: 4, reps: 5, restMinutes: 2, restZone: 1 },
      { kind: "cooldown", minutes: 8, zone: 1 },
    ],
  },
  hill: {
    label: "Leo dốc",
    hint: "Dốc, cầu thang, sức chân",
    tone: "amber",
    defaultMinutes: 50,
    defaultSteps: () => [
      { kind: "warmup", minutes: 10, zone: 2 },
      { kind: "interval", minutes: 2, zone: 4, reps: 8, restMinutes: 2, restZone: 2, label: "Lên dốc" },
      { kind: "cooldown", minutes: 8, zone: 1 },
    ],
  },
  hike: {
    label: "Trekking",
    hint: "Đi bộ đường dài, đeo balo",
    tone: "night",
    defaultMinutes: 180,
    defaultSteps: () => [{ kind: "steady", minutes: 180, zone: 2, label: "Đeo balo 6–8 kg" }],
  },
  strength: { label: "Sức mạnh", hint: "Chân, core, giữ thăng bằng", tone: "ink", defaultMinutes: 40, defaultSteps: () => [] },
  mobility: { label: "Giãn cơ", hint: "Yoga, lăn cơ, hồi phục", tone: "soft", defaultMinutes: 20, defaultSteps: () => [] },
  rest: { label: "Nghỉ", hint: "Ngủ đủ, đi bộ nhẹ", tone: "rest", defaultMinutes: 0, defaultSteps: () => [] },
};

/** Types whose sessions are built from steps (and get a workout shape). */
export const hasSteps = (t: SessionType) => SESSION_INFO[t].defaultSteps().length > 0;

export function newSession(type: SessionType): Session {
  const info = SESSION_INFO[type];
  return {
    id: uid(),
    type,
    title: info.label,
    minutes: info.defaultMinutes,
    steps: info.defaultSteps().map((s) => ({ ...s, id: uid() })),
  };
}

export const emptyWeek = (focus = ""): Week => ({ id: uid(), focus, days: DAY_LABELS.map(() => []) });

/** Deep copy with fresh ids, for "duplicate week/session". */
export function cloneSession(s: Session): Session {
  return { ...s, id: uid(), steps: s.steps.map((st) => ({ ...st, id: uid() })) };
}
export function cloneWeek(w: Week): Week {
  return { id: uid(), focus: w.focus, days: w.days.map((d) => d.map(cloneSession)) };
}

// ---------- maths ----------

/** A step expanded into plain segments of (minutes, zone), in order. */
export function segments(steps: Step[]): { minutes: number; zone: Zone; kind: Step["kind"] }[] {
  const out: { minutes: number; zone: Zone; kind: Step["kind"] }[] = [];
  for (const s of steps) {
    if (s.kind === "interval") {
      const reps = s.reps ?? 1;
      for (let i = 0; i < reps; i++) {
        out.push({ minutes: s.minutes, zone: s.zone, kind: "interval" });
        if ((s.restMinutes ?? 0) > 0 && i < reps - 1) out.push({ minutes: s.restMinutes!, zone: s.restZone ?? 1, kind: "steady" });
      }
    } else {
      out.push({ minutes: s.minutes, zone: s.zone, kind: s.kind });
    }
  }
  return out;
}

export function sessionMinutes(s: Session): number {
  if (s.steps.length === 0) return s.minutes;
  return segments(s.steps).reduce((n, x) => n + x.minutes, 0);
}

/** Training load: minutes weighted by intensity zone. Unitless, for comparing weeks. */
export function sessionLoad(s: Session): number {
  if (s.type === "rest") return 0;
  if (s.steps.length === 0) return s.minutes * (s.type === "strength" ? 3 : 1);
  return segments(s.steps).reduce((n, x) => n + x.minutes * x.zone, 0);
}

export function weekStats(w: Week) {
  const sessions = w.days.flat().filter((s) => s.type !== "rest");
  return {
    sessions: sessions.length,
    minutes: sessions.reduce((n, s) => n + sessionMinutes(s), 0),
    load: sessions.reduce((n, s) => n + sessionLoad(s), 0),
  };
}

export function programStats(p: ProgramStructure) {
  const weeks = p.weeks.map(weekStats);
  const total = weeks.reduce((n, w) => n + w.minutes, 0);
  const sessions = weeks.reduce((n, w) => n + w.sessions, 0);
  return {
    weeks: p.weeks.length,
    sessions,
    perWeek: p.weeks.length ? Math.round((sessions / p.weeks.length) * 10) / 10 : 0,
    hours: Math.round(total / 6) / 10,
    loads: weeks.map((w) => w.load),
  };
}

export const fmtMinutes = (m: number) => {
  if (m <= 0) return "—";
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  return h ? `${h}h${r ? String(r).padStart(2, "0") : ""}` : `${r}'`;
};

// ---------- validation ----------

export class ProgramInputError extends Error {}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 10) / 10)) : fallback;
};
const zone = (v: unknown, fallback: Zone): Zone => {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 || n === 4 || n === 5 ? n : fallback;
};
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,40}$/.test(v) ? v : uid());
const oneOf = <T extends string>(v: unknown, opts: readonly T[], fallback: T): T => (opts.includes(v as T) ? (v as T) : fallback);

function parseStep(raw: unknown): Step {
  const r = (raw ?? {}) as Record<string, unknown>;
  const kind = oneOf(r.kind, ["warmup", "steady", "interval", "cooldown"] as const, "steady");
  const step: Step = { id: id(r.id), kind, minutes: num(r.minutes, 0.5, LIMITS.minutes, 10), zone: zone(r.zone, 2) };
  const label = str(r.label, LIMITS.label);
  if (label) step.label = label;
  if (kind === "interval") {
    step.reps = num(r.reps, 1, LIMITS.reps, 4);
    step.restMinutes = num(r.restMinutes, 0, LIMITS.minutes, 2);
    step.restZone = zone(r.restZone, 1);
  }
  return step;
}

function parseSession(raw: unknown): Session {
  const r = (raw ?? {}) as Record<string, unknown>;
  const type = oneOf(r.type, SESSION_TYPES, "easy");
  const steps = hasSteps(type) && Array.isArray(r.steps) ? r.steps.slice(0, LIMITS.steps).map(parseStep) : [];
  const s: Session = {
    id: id(r.id),
    type,
    title: str(r.title, LIMITS.title) || SESSION_INFO[type].label,
    minutes: num(r.minutes, 0, LIMITS.minutes, SESSION_INFO[type].defaultMinutes),
    steps,
  };
  const notes = str(r.notes, LIMITS.notes);
  if (notes) s.notes = notes;
  if (r.distanceKm !== undefined && r.distanceKm !== null && r.distanceKm !== "") s.distanceKm = num(r.distanceKm, 0, 200, 0);
  return s;
}

/** Cleans program JSON from the client or the database: unknown fields dropped, numbers clamped. */
export function parseStructure(raw: unknown): ProgramStructure {
  const weeksIn = (raw as { weeks?: unknown } | null)?.weeks;
  if (!Array.isArray(weeksIn)) throw new ProgramInputError("Giáo án không hợp lệ.");
  if (weeksIn.length === 0) throw new ProgramInputError("Giáo án cần ít nhất một tuần.");
  if (weeksIn.length > LIMITS.weeks) throw new ProgramInputError(`Giáo án tối đa ${LIMITS.weeks} tuần.`);
  return {
    weeks: weeksIn.map((w) => {
      const r = (w ?? {}) as Record<string, unknown>;
      const days = Array.isArray(r.days) ? r.days : [];
      return {
        id: id(r.id),
        focus: str(r.focus, LIMITS.focus),
        days: DAY_LABELS.map((_, i) => (Array.isArray(days[i]) ? (days[i] as unknown[]).slice(0, LIMITS.perDay).map(parseSession) : [])),
      };
    }),
  };
}

export function parseDraft(raw: Record<string, unknown>): ProgramDraft {
  const title = str(raw.title, LIMITS.title);
  if (title.length < 3) throw new ProgramInputError("Đặt tên giáo án (ít nhất 3 ký tự).");
  const level = num(raw.level, 1, 3, 1);
  return {
    title,
    summary: str(raw.summary, LIMITS.summary),
    sport: oneOf(raw.sport, SPORTS, "running"),
    level: (level === 2 ? 2 : level === 3 ? 3 : 1) as 1 | 2 | 3,
    priceVnd: Math.round(num(raw.priceVnd, 0, 50_000_000, 0) / 1000) * 1000,
    theme: oneOf(raw.theme, THEMES, "brand"),
    structure: parseStructure(raw.structure),
  };
}

/** Minutes for a step: 0.5 → "30s", 1.5 → "1,5'", 12 → "12'". */
export const fmtStep = (m: number) => (m < 1 ? `${Math.round(m * 60)}s` : `${m.toLocaleString("vi-VN")}'`);

/** One line describing a session's steps, also used as the workout shape's accessible label. */
export function describeSteps(steps: Step[]): string {
  return steps
    .map((s) =>
      s.kind === "interval"
        ? `${s.reps ?? 1} × (${fmtStep(s.minutes)} ${ZONE_LABEL[s.zone].toLowerCase()}${s.restMinutes ? ` / ${fmtStep(s.restMinutes)} ${ZONE_LABEL[s.restZone ?? 1].toLowerCase()}` : ""})`
        : `${s.label ?? STEP_LABEL[s.kind]} ${fmtStep(s.minutes)} ${ZONE_LABEL[s.zone].toLowerCase()}`,
    )
    .join(", ");
}
