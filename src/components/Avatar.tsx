import { initials } from "@/lib/format";

// Each person gets one of three gradients, picked from their name so it stays the same everywhere.
const FILLS = ["bg-grad-brand text-green-ink", "bg-grad-sun text-orange-ink", "bg-grad-night text-white"];
const SIZES = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-lg", xl: "h-24 w-24 text-3xl" };

function fillFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return FILLS[h % FILLS.length];
}

export function Avatar({ name, size = "md", ring = false }: { name: string; size?: keyof typeof SIZES; ring?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-extrabold ${SIZES[size]} ${fillFor(name)} ${
        ring ? "ring-4 ring-white shadow-card" : ""
      }`}
    >
      {initials(name)}
    </span>
  );
}
