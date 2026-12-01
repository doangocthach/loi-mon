// GPX parsing and track statistics. Pure functions (no database), so they can be unit tested.
import { gpx } from "@tmcw/togeojson";
import { DOMParser } from "@xmldom/xmldom";
import { badInput } from "@/lib/errors";

export type TrackPoint = { lat: number; lng: number; ele: number | null; time: number | null };
export type Summit = { id: string; lat: number; lng: number };
export type LineString = { type: "LineString"; coordinates: [number, number][] };

export type TrackStats = {
  distanceKm: number;
  elevationGain: number;
  durationMin: number;
  startedAt: Date | null;
  line: LineString;
  /** Ids of the summits some point came within SUMMIT_RADIUS_M of. */
  reached: string[];
};

export const SUMMIT_RADIUS_M = 150;
export const MAX_LINE_POINTS = 500;
const MAX_POINTS = 500_000;
/** Altitude changes smaller than this are treated as GPS noise. */
const ELEVATION_THRESHOLD_M = 3;
const SMOOTHING_WINDOW = 5;

/** Great-circle distance in metres. */
export function haversineM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Reads track segments (and routes, for files with no track) from GPX text. */
export function parseGpx(xml: string): TrackPoint[][] {
  let doc;
  try {
    doc = new DOMParser({ onError: () => {} }).parseFromString(xml, "text/xml");
  } catch {
    throw badInput("File GPX không đọc được.");
  }
  if (doc?.documentElement?.nodeName?.toLowerCase() !== "gpx") throw badInput("File này không phải GPX.");

  const segments: TrackPoint[][] = [];
  for (const f of gpx(doc).features) {
    const g = f.geometry;
    if (!g || (g.type !== "LineString" && g.type !== "MultiLineString")) continue;
    const lines = g.type === "LineString" ? [g.coordinates] : g.coordinates;
    const rawTimes = (f.properties?.coordinateProperties as { times?: unknown } | undefined)?.times;
    const timesFor = (i: number): unknown[] =>
      Array.isArray(rawTimes) ? (g.type === "LineString" ? rawTimes : Array.isArray(rawTimes[i]) ? rawTimes[i] : []) : [];
    lines.forEach((coords, i) => {
      const times = timesFor(i);
      const seg: TrackPoint[] = [];
      coords.forEach(([lng, lat, ele], k) => {
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
        const t = typeof times[k] === "string" ? Date.parse(times[k] as string) : NaN;
        seg.push({ lat, lng, ele: Number.isFinite(ele) ? ele : null, time: Number.isFinite(t) ? t : null });
      });
      if (seg.length) segments.push(seg);
    });
  }

  const total = segments.reduce((n, s) => n + s.length, 0);
  if (total < 2) throw badInput("File GPX không có đường đi (cần ít nhất 2 điểm).");
  if (total > MAX_POINTS) throw badInput("File GPX có quá nhiều điểm.");
  return segments;
}

/** Climb in metres after smoothing, ignoring wiggles below the noise threshold. */
export function elevationGain(segments: TrackPoint[][]): number {
  let gain = 0;
  for (const seg of segments) {
    const eles = seg.map((p) => p.ele).filter((e): e is number => e !== null);
    if (eles.length < 2) continue;
    const half = Math.floor(SMOOTHING_WINDOW / 2);
    const smooth = eles.map((_, i) => {
      const w = eles.slice(Math.max(0, i - half), i + half + 1);
      return w.reduce((s, e) => s + e, 0) / w.length;
    });
    let anchor = smooth[0];
    for (const e of smooth.slice(1)) {
      if (e - anchor >= ELEVATION_THRESHOLD_M) {
        gain += e - anchor;
        anchor = e;
      } else if (anchor - e >= ELEVATION_THRESHOLD_M) {
        anchor = e;
      }
    }
  }
  return Math.round(gain);
}

/** Douglas–Peucker on a local flat projection, loosening the tolerance until the line is short enough. */
export function simplify(points: { lat: number; lng: number }[], maxPoints = MAX_LINE_POINTS): { lat: number; lng: number }[] {
  if (points.length <= maxPoints) return points;
  const lat0 = (points[0].lat * Math.PI) / 180;
  const xy = points.map((p) => [p.lng * 111_320 * Math.cos(lat0), p.lat * 110_540] as const);

  const keep = (tolerance: number) => {
    const kept = new Uint8Array(points.length);
    kept[0] = kept[points.length - 1] = 1;
    const stack: [number, number][] = [[0, points.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop()!;
      const [ax, ay] = xy[a];
      const [bx, by] = xy[b];
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy;
      let far = -1;
      let farDist = tolerance;
      for (let i = a + 1; i < b; i++) {
        const [px, py] = xy[i];
        const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
        const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
        if (d > farDist) {
          far = i;
          farDist = d;
        }
      }
      if (far !== -1) {
        kept[far] = 1;
        stack.push([a, far], [far, b]);
      }
    }
    return points.filter((_, i) => kept[i]);
  };

  let tolerance = 2;
  let out = keep(tolerance);
  while (out.length > maxPoints) {
    tolerance *= 1.6;
    out = keep(tolerance);
  }
  return out;
}

export function trackStats(segments: TrackPoint[][], summits: Summit[]): TrackStats {
  let meters = 0;
  for (const seg of segments) for (let i = 1; i < seg.length; i++) meters += haversineM(seg[i - 1], seg[i]);

  const all = segments.flat();
  // A loop, not Math.min(...times): spreading hundreds of thousands of args overflows the stack.
  let start: number | null = null;
  let end: number | null = null;
  for (const { time } of all) {
    if (time === null) continue;
    if (start === null || time < start) start = time;
    if (end === null || time > end) end = time;
  }

  const reached = summits
    .filter((s) => all.some((p) => Math.abs(p.lat - s.lat) < 0.01 && haversineM(p, s) <= SUMMIT_RADIUS_M))
    .map((s) => s.id);

  return {
    distanceKm: Math.round(meters / 100) / 10,
    elevationGain: elevationGain(segments),
    durationMin: start !== null && end !== null ? Math.round((end - start) / 60_000) : 0,
    startedAt: start !== null ? new Date(start) : null,
    line: {
      type: "LineString",
      coordinates: simplify(all).map((p) => [+p.lng.toFixed(5), +p.lat.toFixed(5)]),
    },
    reached,
  };
}
