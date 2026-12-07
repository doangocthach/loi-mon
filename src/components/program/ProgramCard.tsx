import Link from "next/link";
import { CalendarRange, Lock } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { LoadChart, THEME_BG, THEME_CHART } from "@/components/program/ProgramVisuals";
import { vnd } from "@/lib/format";
import { SPORT_LABEL } from "@/lib/programs";
import type { ProgramSummary } from "@/lib/services/programs";
import { DIFFICULTY_LABEL } from "@/lib/types";

export function ProgramCard({ program: p, href }: { program: ProgramSummary; href?: string }) {
  return (
    <article className="group card overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={href ?? `/giao-an/${p.id}`} className="block">
        <div className={`relative overflow-hidden p-4 ${THEME_BG[p.theme]}`}>
          <div className="bg-grad-sun absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-30 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-2 text-xs font-bold">
            <span className="chip bg-white/20">
              {SPORT_LABEL[p.sport]} · {DIFFICULTY_LABEL[p.level]}
            </span>
            {!p.published && (
              <span className="chip bg-white/90 text-ink">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Nháp
              </span>
            )}
          </div>
          <h3 className="relative mt-3 line-clamp-2 min-h-[2.6em] text-lg">{p.title}</h3>
          <div className="relative mt-3">
            <LoadChart loads={p.stats.loads} tone={THEME_CHART[p.theme]} height={34} />
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <Avatar name={p.creator.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{p.creator.name}</p>
            <p className="flex items-center gap-1 text-xs text-muted">
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
              {p.stats.weeks} tuần · {p.stats.perWeek} buổi/tuần
            </p>
          </div>
          <p className="text-right text-sm leading-tight font-extrabold">{p.priceVnd ? vnd(p.priceVnd) : "Miễn phí"}</p>
        </div>
      </Link>
    </article>
  );
}
