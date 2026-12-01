import Link from "next/link";
import { Mountain } from "lucide-react";

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 text-lg font-extrabold tracking-tight ${onDark ? "text-white" : ""}`}>
      <span className="bg-grad-brand grid h-9 w-9 place-items-center rounded-xl text-green-ink shadow-glow">
        <Mountain className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
      </span>
      Lối Mòn
    </Link>
  );
}
