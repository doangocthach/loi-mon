"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, Compass, Mountain, UserRound, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; short: string; icon: LucideIcon; match: (path: string) => boolean };

// Pages register here as they are built.
const NAV: Item[] = [
  { href: "/#tours", label: "Tour", short: "Tour", icon: Mountain, match: (p) => p === "/" || p.startsWith("/tour/") },
  { href: "/kham-pha", label: "Khám phá", short: "Khám phá", icon: Compass, match: (p) => p.startsWith("/kham-pha") || p.startsWith("/u/") },
  { href: "/giao-an", label: "Giáo án", short: "Giáo án", icon: ClipboardList, match: (p) => p.startsWith("/giao-an") },
  { href: "/chuyen-cua-toi", label: "Chuyến của tôi", short: "Chuyến đi", icon: CalendarDays, match: (p) => p.startsWith("/chuyen-cua-toi") },
  { href: "/ho-so", label: "Hồ sơ", short: "Hồ sơ", icon: UserRound, match: (p) => p.startsWith("/ho-so") },
];

/** Top links from the md breakpoint up, with a gradient underline on the current page. */
export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
      {NAV.map((n) => {
        const active = n.match(path);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`relative px-3 py-2 text-sm font-semibold transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {n.label}
            {active && <span className="bg-grad-brand absolute inset-x-3 -bottom-[13px] h-[3px] rounded-full" aria-hidden="true" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Tab bar fixed to the bottom of the screen on phones and small tablets. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(14_26_19/0.25)] backdrop-blur-xl md:hidden">
      <ul className="grid grid-cols-5">
        {NAV.map(({ href, short, icon: Icon, match }) => {
          const active = match(path);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? "text-ink" : "text-muted"}`}
              >
                <span
                  className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-grad-brand text-green-ink shadow-glow" : "text-muted"}`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                {short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
