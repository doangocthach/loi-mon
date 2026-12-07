// A program attached to a post on Khám phá. No server imports: the client feed renders it too.
import Link from "next/link";
import { ArrowRight, ClipboardList, Lock } from "lucide-react";
import { LoadChart, THEME_BG, THEME_CHART } from "@/components/program/ProgramVisuals";
import { vnd } from "@/lib/format";
import { SPORT_LABEL } from "@/lib/programs";
import type { AttachedProgram } from "@/lib/services/posts";
import { DIFFICULTY_LABEL } from "@/lib/types";

export function AttachedProgramCard({ program: p }: { program: AttachedProgram }) {
  return (
    <Link
      href={`/giao-an/${p.id}`}
      className="group mt-4 block overflow-hidden rounded-2xl ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className={`relative overflow-hidden p-4 ${THEME_BG[p.theme]}`}>
        <div className="bg-grad-sun absolute -top-12 -right-10 h-32 w-32 rounded-full opacity-30 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/20" aria-hidden="true">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-bold opacity-75">
                Giáo án · {SPORT_LABEL[p.sport]} · {DIFFICULTY_LABEL[p.level]}
                {!p.published && (
                  <span className="chip bg-white/90 px-1.5 py-0 text-[10px] text-ink">
                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                    Đã ẩn
                  </span>
                )}
              </p>
              <p className="mt-0.5 line-clamp-2 text-lg leading-tight font-extrabold">{p.title}</p>
            </div>
          </div>
          {p.loads.length > 0 && (
            <div className="w-full sm:w-52">
              <LoadChart loads={p.loads} tone={THEME_CHART[p.theme]} height={34} />
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-bg px-4 py-3 text-sm">
        <span className="text-muted">
          {p.weeks} tuần · {p.perWeek.toLocaleString("vi-VN")} buổi/tuần
        </span>
        <span className="flex items-center gap-3">
          <b className="font-extrabold">{p.priceVnd ? vnd(p.priceVnd) : "Miễn phí"}</b>
          <span className="btn btn-primary btn-sm">
            Xem giáo án
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </span>
      </div>
    </Link>
  );
}
