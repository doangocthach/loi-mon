"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { LineString } from "@/lib/tracks";

/**
 * GPS track on OpenStreetMap tiles. Leaflet is only downloaded once the map scrolls
 * near the viewport, so a long feed doesn't load a map library per post up front.
 */
export function TrackMap({ line, label }: { line: LineString; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let map: import("leaflet").Map | undefined;
    let cancelled = false;

    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const L = (await import("leaflet")).default;
        if (cancelled) return;

        const css = getComputedStyle(document.documentElement);
        const green = css.getPropertyValue("--green-deep").trim() || "#0f7a3d";
        const orange = css.getPropertyValue("--orange").trim() || "#ff7a1a";

        // Whole zoom levels only: fractional zoom scales tiles and shows seams between them.
        map = L.map(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 17,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);

        const points = line.coordinates.map(([lng, lat]) => L.latLng(lat, lng));
        const path = L.polyline(points, { color: green, weight: 4, opacity: 0.9 }).addTo(map);
        const dot = (color: string) => ({ radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 });
        L.circleMarker(points[0], dot(green)).bindTooltip("Xuất phát").addTo(map);
        L.circleMarker(points[points.length - 1], dot(orange)).bindTooltip("Kết thúc").addTo(map);
        map.fitBounds(path.getBounds(), { padding: [24, 24] });
      },
      { rootMargin: "300px" },
    );
    io.observe(el);

    return () => {
      cancelled = true;
      io.disconnect();
      map?.remove();
    };
  }, [line]);

  // `isolate` keeps Leaflet's high z-index panes under the sticky site header.
  return <div ref={ref} role="img" aria-label={label} className="relative isolate z-0 h-64 overflow-hidden rounded-3xl bg-surface sm:h-72" />;
}
