"use client";

import { useRouter } from "next/navigation";
import type { TourSort } from "@/lib/services/listings";

const OPTIONS: [TourSort, string][] = [
  ["suggested", "Sắp khởi hành"],
  ["price", "Giá thấp trước"],
  ["altitude", "Đỉnh cao trước"],
  ["distance", "Tuyến ngắn trước"],
];

export function SortSelect({ value, level }: { value: TourSort; level: number | null }) {
  const router = useRouter();
  return (
    <label className="ml-auto flex items-center gap-2 text-sm text-muted">
      Sắp xếp
      <select
        value={value}
        onChange={(e) => {
          const q = new URLSearchParams();
          if (level) q.set("level", String(level));
          if (e.target.value !== "suggested") q.set("sort", e.target.value);
          router.push(q.size ? `/?${q}#tours` : "/#tours", { scroll: false });
        }}
        className="rounded-full border border-line bg-bg px-3.5 py-2 font-medium text-ink"
      >
        {OPTIONS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
