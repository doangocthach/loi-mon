"use client";

import { useRouter } from "next/navigation";
import { ArrowDownUp } from "lucide-react";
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
    <label className="relative flex items-center">
      <span className="sr-only">Sắp xếp</span>
      <ArrowDownUp className="pointer-events-none absolute left-3 h-4 w-4 text-orange" aria-hidden="true" />
      <select
        value={value}
        onChange={(e) => {
          const q = new URLSearchParams();
          if (level) q.set("level", String(level));
          if (e.target.value !== "suggested") q.set("sort", e.target.value);
          router.push(q.size ? `/?${q}#tours` : "/#tours", { scroll: false });
        }}
        className="h-10 appearance-none rounded-xl border border-line bg-bg pr-4 pl-9 text-sm font-semibold text-ink shadow-xs"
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
