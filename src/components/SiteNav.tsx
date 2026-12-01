"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, Mountain, UserRound, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; short: string; icon: LucideIcon; match: (path: string) => boolean };

// Pages register here as they are built.
const NAV: Item[] = [
  { href: "/#tours", label: "Tour", short: "Tour", icon: Mountain, match: (p) => p === "/" || p.startsWith("/tour/") },
  { href: "/nhat-ky", label: "Nhật ký", short: "Nhật ký", icon: BookOpen, match: (p) => p.startsWith("/nhat-ky") },
  { href: "/chuyen-cua-toi", label: "Chuyến của tôi", short: "Chuyến đi", icon: CalendarDays, match: (p) => p.startsWith("/chuyen-cua-toi") },
  { href: "/ho-so", label: "Hồ sơ", short: "Hồ sơ", icon: UserRound, match: (p) => p.startsWith("/ho-so") },
];

/** Top links from the sm breakpoint up. */
export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="hidden gap-1 sm:flex">
      {NAV.map((n) => {
        const active = n.match(path);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-2 text-sm font-medium ${active ? "bg-green-soft text-green-deep" : "hover:bg-surface"}`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Tab bar fixed to the bottom of the screen on phones. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid grid-cols-4">
        {NAV.map(({ href, short, icon: Icon, match }) => {
          const active = match(path);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${active ? "text-green-deep" : "text-muted"}`}
              >
                <Icon className={`h-5 w-5 ${active ? "text-green-deep" : "text-orange"}`} aria-hidden="true" />
                {short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
