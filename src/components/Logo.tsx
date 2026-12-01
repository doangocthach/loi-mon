import Link from "next/link";
import { Mountain } from "lucide-react";

export function Logo() {
  return (
    <Link href="/" className="mr-auto flex items-center gap-2 text-lg font-bold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-green text-green-ink">
        <Mountain className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden="true" />
      </span>
      Lối Mòn
    </Link>
  );
}
