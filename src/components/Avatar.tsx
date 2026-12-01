import { initials } from "@/lib/format";

export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-orange-soft font-bold text-orange-deep ${
        size === "lg" ? "h-16 w-16 text-xl" : "h-10 w-10 text-sm"
      }`}
    >
      {initials(name)}
    </span>
  );
}
