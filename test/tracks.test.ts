import { describe, expect, it } from "vitest";
import { ServiceError } from "@/lib/errors";
import { elevationGain, haversineM, MAX_LINE_POINTS, parseGpx, simplify, SUMMIT_RADIUS_M, trackStats, type TrackPoint } from "@/lib/tracks";

const M_PER_DEG_LAT = 111_195; // R = 6371 km

type P = { lat: number; lng: number; ele?: number; time?: string };
const trkpt = (p: P) =>
  `<trkpt lat="${p.lat}" lon="${p.lng}">${p.ele !== undefined ? `<ele>${p.ele}</ele>` : ""}${p.time ? `<time>${p.time}</time>` : ""}</trkpt>`;
const gpx = (...segments: P[][]) =>
  `<?xml version="1.0"?><gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>t</name>${segments
    .map((s) => `<trkseg>${s.map(trkpt).join("")}</trkseg>`)
    .join("")}</trk></gpx>`;

/** n+1 points walking north from (lat, lng), `stepM` metres apart. */
const northward = (lat: number, lng: number, n: number, stepM: number, ele = (_i: number) => 1000): TrackPoint[] =>
  Array.from({ length: n + 1 }, (_, i) => ({ lat: lat + (i * stepM) / M_PER_DEG_LAT, lng, ele: ele(i), time: null }));

describe("haversineM", () => {
  it("measures one degree of latitude", () => {
    expect(haversineM({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(M_PER_DEG_LAT, -1);
  });
});

describe("parseGpx", () => {
  it("reads coordinates, elevation and time from every segment", () => {
    const segs = parseGpx(
      gpx(
        [
          { lat: 22.6, lng: 103.6, ele: 2100, time: "2026-03-14T23:30:00Z" },
          { lat: 22.601, lng: 103.6, ele: 2110, time: "2026-03-14T23:31:00Z" },
        ],
        // Second segment has no elevation or times: times must not shift between segments.
        [
          { lat: 22.602, lng: 103.6 },
          { lat: 22.603, lng: 103.6 },
        ],
      ),
    );
    expect(segs).toHaveLength(2);
    expect(segs[0][0]).toEqual({ lat: 22.6, lng: 103.6, ele: 2100, time: Date.parse("2026-03-14T23:30:00Z") });
    expect(segs[0][1].time).toBe(Date.parse("2026-03-14T23:31:00Z"));
    expect(segs[1][0]).toEqual({ lat: 22.602, lng: 103.6, ele: null, time: null });
  });

  it("falls back to routes when there is no track", () => {
    const xml = `<gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><rte><rtept lat="1" lon="2"/><rtept lat="1.001" lon="2"/></rte></gpx>`;
    expect(parseGpx(xml)[0]).toHaveLength(2);
  });

  it.each([
    ["not XML", "hello"],
    ["another format", `<kml><Document/></kml>`],
    ["a single point", gpx([{ lat: 1, lng: 2 }])],
    ["no points", gpx([])],
  ])("rejects %s with a user-facing error", (_label, xml) => {
    expect(() => parseGpx(xml)).toThrow(ServiceError);
  });
});

describe("elevationGain", () => {
  it("ignores GPS jitter on flat ground", () => {
    const flat = northward(0, 0, 200, 10, (i) => 1000 + (i % 2 ? 2 : -2));
    expect(elevationGain([flat])).toBe(0);
  });

  it("counts a steady climb despite noise", () => {
    const climb = northward(0, 0, 500, 10, (i) => 1000 + i + (i % 2 ? 1.5 : -1.5));
    expect(elevationGain([climb])).toBeGreaterThanOrEqual(495);
    expect(elevationGain([climb])).toBeLessThanOrEqual(505);
  });

  it("counts only the way up on an out-and-back", () => {
    const up = northward(0, 0, 300, 10, (i) => 1000 + i * 2);
    const down = [...up].reverse();
    expect(elevationGain([[...up, ...down]])).toBeCloseTo(600, -1);
  });
});

describe("simplify", () => {
  it("keeps long tracks under the stored point limit, endpoints included", () => {
    const pts = Array.from({ length: 5000 }, (_, i) => ({ lat: i / 10_000, lng: Math.sin(i / 40) / 1000 }));
    const out = simplify(pts);
    expect(out.length).toBeLessThanOrEqual(MAX_LINE_POINTS);
    expect(out[0]).toBe(pts[0]);
    expect(out[out.length - 1]).toBe(pts[pts.length - 1]);
  });
});

describe("trackStats", () => {
  const summit = { id: "peak", lat: 22.6339, lng: 103.6197 };
  const endingAt = (metresSouth: number) => [northward(summit.lat - (1000 + metresSouth) / M_PER_DEG_LAT, summit.lng, 100, 10)];

  it(`counts the summit within ${SUMMIT_RADIUS_M} m`, () => {
    expect(trackStats(endingAt(SUMMIT_RADIUS_M - 10), [summit]).reached).toEqual(["peak"]);
  });

  it(`does not count a point ${SUMMIT_RADIUS_M + 10} m away`, () => {
    expect(trackStats(endingAt(SUMMIT_RADIUS_M + 10), [summit]).reached).toEqual([]);
  });

  it("measures distance, duration and start time", () => {
    const pts = northward(10, 100, 100, 10).map((p, i) => ({ ...p, time: Date.parse("2026-01-01T00:00:00Z") + i * 36_000 }));
    const s = trackStats([pts], []);
    expect(s.distanceKm).toBe(1);
    expect(s.durationMin).toBe(60);
    expect(s.startedAt?.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(s.line.coordinates[0]).toEqual([100, 10]);
  });

  it("reports no duration or start without timestamps", () => {
    const s = trackStats([northward(10, 100, 10, 10)], []);
    expect(s.durationMin).toBe(0);
    expect(s.startedAt).toBeNull();
  });
});
