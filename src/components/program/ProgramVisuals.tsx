// Pictures of a program: session icons, the workout "shape" and the weekly load chart.
// No hooks and no server imports, so server pages and the client builder both use them.
import { Dumbbell, Footprints, Leaf, Moon, Mountain, Route, TrendingUp, Zap, type LucideIcon } from "lucide-react";
import {
  describeSteps,
  fmtMinutes,
  segments,
  SESSION_INFO,
  sessionMinutes,
  type Session,
  type SessionType,
  type Step,
  type Theme,
  type Zone,
} from "@/lib/programs";

export const SESSION_ICON: Record<SessionType, LucideIcon> = {
  easy: Footprints,
  long: Route,
  interval: Zap,
  hill: TrendingUp,
  hike: Mountain,
  strength: Dumbbell,
  mobility: Leaf,
  rest: Moon,
};

// tile: icon square; soft: card background. Built from the design tokens only.
const TONE: Record<string, { tile: string; soft: string }> = {
  green: { tile: "bg-grad-brand text-green-ink", soft: "bg-green-soft" },
  teal: { tile: "bg-teal text-night", soft: "bg-teal/10" },
  orange: { tile: "bg-grad-sun text-orange-ink", soft: "bg-orange-soft" },
  amber: { tile: "bg-amber text-orange-ink", soft: "bg-amber/15" },
  night: { tile: "bg-grad-night text-white", soft: "bg-night/[0.06]" },
  ink: { tile: "bg-ink text-white", soft: "bg-ink/[0.06]" },
  soft: { tile: "bg-green-soft text-green-deep ring-1 ring-green/30", soft: "bg-green-soft/60" },
  rest: { tile: "bg-surface text-muted ring-1 ring-line", soft: "bg-surface" },
};
export const toneOf = (t: SessionType) => TONE[SESSION_INFO[t].tone];

/** Load chart bars that read well on each cover. */
export const THEME_CHART: Record<Theme, "white" | "ink"> = { brand: "ink", sun: "ink", night: "white" };

export const THEME_BG: Record<Theme, string> = {
  brand: "bg-grad-brand text-green-ink",
  sun: "bg-grad-sun text-orange-ink",
  night: "bg-grad-night text-white",
};

/** Fill per intensity zone: cool to hot. */
export const ZONE_FILL: Record<Zone, string> = {
  1: "color-mix(in srgb, var(--muted) 45%, transparent)",
  2: "var(--green)",
  3: "var(--teal)",
  4: "var(--amber)",
  5: "var(--orange)",
};

export function SessionIcon({ type, size = "md" }: { type: SessionType; size?: "sm" | "md" | "lg" }) {
  const Icon = SESSION_ICON[type];
  const box = size === "sm" ? "h-7 w-7 rounded-lg" : size === "lg" ? "h-11 w-11 rounded-xl" : "h-9 w-9 rounded-xl";
  const icon = size === "sm" ? "h-3.5 w-3.5" : size === "lg" ? "h-5 w-5" : "h-4 w-4";
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center ${box} ${toneOf(type).tile}`}>
      <Icon className={icon} />
    </span>
  );
}

/**
 * The workout as bars: width is time, height is intensity. A 5 × 3' interval set
 * shows as five tall bars with short gaps, so a plan can be read at a glance.
 */
export function WorkoutShape({ steps, height = 28, axis = false }: { steps: Step[]; height?: number; axis?: boolean }) {
  const segs = segments(steps);
  const total = segs.reduce((n, s) => n + s.minutes, 0);
  if (total <= 0) return null;
  const W = 300;
  const gap = segs.length > 40 ? 0.5 : 1.5;
  let x = 0;
  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" role="img" aria-label={describeSteps(steps)} className="block w-full" style={{ height }}>
        {segs.map((s, i) => {
          const w = (s.minutes / total) * W;
          const h = Math.max(3, (s.zone / 5) * height);
          const rect = <rect key={i} x={x + gap / 2} y={height - h} width={Math.max(0.8, w - gap)} height={h} rx={Math.min(3, w / 3)} fill={ZONE_FILL[s.zone]} />;
          x += w;
          return rect;
        })}
      </svg>
      {axis && (
        <figcaption className="mt-1 flex justify-between text-[11px] font-semibold text-muted">
          <span>0&apos;</span>
          <span>{fmtMinutes(total)}</span>
        </figcaption>
      )}
    </figure>
  );
}

const BAR = {
  brand: "bg-grad-brand opacity-80 group-hover:opacity-100",
  white: "bg-white/75 group-hover:bg-white",
  ink: "bg-night/55 group-hover:bg-night/80",
};

/**
 * Weekly load as a bar chart. With `linked`, each bar jumps to its week (#tuan-N) on pages
 * that render the weeks; leave it off inside another link (ProgramCard) to avoid <a> in <a>.
 */
export function LoadChart({
  loads,
  tone = "brand",
  height = 72,
  highlight,
  linked = false,
}: {
  loads: number[];
  tone?: keyof typeof BAR;
  height?: number;
  highlight?: number;
  linked?: boolean;
}) {
  const onDark = tone === "white";
  const max = Math.max(1, ...loads);
  const label = `Khối lượng ${loads.length} tuần`;
  const bar = (l: number, i: number) => (
    <>
      <span
        className={`w-full rounded-md transition-[height] duration-300 ${i === highlight ? "bg-grad-sun" : BAR[tone]}`}
        style={{ height: Math.max(4, (l / max) * height) }}
      />
      <span className={`text-[10px] font-bold ${onDark ? "text-white/70" : tone === "ink" ? "text-current opacity-70" : "text-muted"}`}>T{i + 1}</span>
    </>
  );
  const cell = "group flex min-w-0 flex-1 flex-col items-center gap-1";

  return linked ? (
    <nav className="flex items-end gap-1.5" style={{ height: height + 18 }} aria-label={`${label}, chọn để tới tuần`}>
      {loads.map((l, i) => (
        <a key={i} href={`#tuan-${i + 1}`} className={cell} aria-label={`Tuần ${i + 1}`}>
          {bar(l, i)}
        </a>
      ))}
    </nav>
  ) : (
    <div className="flex items-end gap-1.5" style={{ height: height + 18 }} role="img" aria-label={label}>
      {loads.map((l, i) => (
        <span key={i} className={cell}>
          {bar(l, i)}
        </span>
      ))}
    </div>
  );
}

/** A session as a small card: icon, title, time and its shape. */
export function SessionCardBody({ session: s }: { session: Session }) {
  const minutes = sessionMinutes(s);
  return (
    <div className={`rounded-xl p-2 ${toneOf(s.type).soft}`}>
      <div className="flex items-center justify-between gap-1">
        <SessionIcon type={s.type} size="sm" />
        <span className="truncate text-[11px] font-bold text-muted">
          {s.type === "rest" ? "Nghỉ" : fmtMinutes(minutes)}
          {s.distanceKm ? ` · ${s.distanceKm.toLocaleString("vi-VN")}km` : ""}
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-tight font-bold">{s.title}</p>
      {s.steps.length > 0 && (
        <div className="mt-2">
          <WorkoutShape steps={s.steps} height={18} />
        </div>
      )}
    </div>
  );
}
