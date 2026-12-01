import { num } from "@/lib/format";

type Props = { profile: number[]; distanceKm: number; name: string };

/**
 * Elevation along the route. The SVG stretches to any width; labels and the summit
 * marker are HTML so they stay crisp and readable on phones.
 */
export function ElevationChart({ profile, distanceKm, name }: Props) {
  const top = Math.max(...profile);
  const lo = Math.floor((Math.min(...profile) - 200) / 500) * 500;
  const hi = Math.ceil((top + 150) / 500) * 500;
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t += 500) ticks.push(t);

  const yPct = (a: number) => ((hi - a) / (hi - lo)) * 100;
  const step = 100 / (profile.length - 1);
  const pts = profile.map((a, i) => `${(i * step).toFixed(2)},${yPct(a).toFixed(2)}`);
  const peakIndex = profile.indexOf(top);

  return (
    <figure>
      <div className="grid grid-cols-[52px_1fr]">
        <div className="relative h-56" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-y-1/2 text-xs text-muted" style={{ top: `${yPct(t)}%` }}>
              {num(t)} m
            </span>
          ))}
        </div>
        <div className="relative h-56">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${yPct(t)}%` }} />
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label={`Độ cao tuyến ${name}: xuất phát ${profile[0]} m, đỉnh ${top} m, dài ${distanceKm} km`}
          >
            <defs>
              <linearGradient id="elev-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--green)" stopOpacity="0.45" />
                <stop offset="1" stopColor="var(--green)" stopOpacity="0.04" />
              </linearGradient>
            </defs>
            <polygon points={`0,100 ${pts.join(" ")} 100,100`} fill="url(#elev-fill)" />
            <polyline points={pts.join(" ")} fill="none" stroke="var(--green-deep)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${peakIndex * step}%`, top: `${yPct(top)}%` }}
          >
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-orange px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-orange-ink">
              Đỉnh {num(top)} m
            </span>
            <span className="block h-3.5 w-3.5 rounded-full border-[3px] border-white bg-orange shadow-[0_0_0_4px_rgba(255,122,26,.2)]" />
          </div>
        </div>
      </div>
      <figcaption className="mt-2 ml-[52px] flex justify-between text-xs text-muted">
        <span>Xuất phát {num(profile[0])} m</span>
        <span>{distanceKm} km</span>
      </figcaption>
    </figure>
  );
}
