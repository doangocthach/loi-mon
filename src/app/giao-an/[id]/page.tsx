import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarRange, Clock, Lock, PenLine, Repeat, Share2 } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { LoadChart, SessionIcon, THEME_BG, THEME_CHART, WorkoutShape } from "@/components/program/ProgramVisuals";
import { getCurrentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import { vnd } from "@/lib/format";
import { DAY_LABELS, DAY_NAMES, describeSteps, fmtMinutes, segments, SPORT_LABEL, sessionMinutes, weekStats, type Session } from "@/lib/programs";
import { getProgram } from "@/lib/services/programs";
import { DIFFICULTY_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await db.program.findUnique({ where: { id: (await params).id }, select: { title: true, summary: true, published: true } });
  return p?.published ? { title: p.title, description: p.summary || undefined } : { title: "Giáo án" };
}

function SessionDetail({ s }: { s: Session }) {
  const minutes = sessionMinutes(s);
  return (
    <div className="card p-3.5">
      <div className="flex items-center gap-3">
        <SessionIcon type={s.type} />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">{s.title}</p>
          <p className="text-xs font-semibold text-muted">
            {s.type === "rest" ? "Hồi phục" : fmtMinutes(minutes)}
            {s.distanceKm ? ` · ${s.distanceKm.toLocaleString("vi-VN")} km` : ""}
          </p>
        </div>
      </div>
      {s.steps.length > 0 && (
        <div className="mt-3">
          {/* A one-step session would draw as a single flat bar; the sentence says it better. */}
          {segments(s.steps).length > 1 && <WorkoutShape steps={s.steps} height={40} axis />}
          <p className="mt-1.5 text-xs text-muted">{describeSteps(s.steps)}</p>
        </div>
      )}
      {s.notes && <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-sm">{s.notes}</p>}
    </div>
  );
}

export default async function ProgramPage({ params }: { params: Params }) {
  const me = await getCurrentUser();
  const p = await getProgram(me.id, (await params).id).catch((e) => {
    if (e instanceof ServiceError && e.status === 404) notFound();
    throw e;
  });
  const onDark = p.theme === "night";

  return (
    <div className="pt-5">
      <Link href="/giao-an" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Tất cả giáo án
      </Link>

      {!p.published && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-orange-soft px-4 py-3 text-sm font-semibold text-orange-deep">
          <Lock className="h-4 w-4" aria-hidden="true" />
          Bản nháp: chỉ bạn thấy trang này. Xuất bản trong trình soạn để chia sẻ link.
        </p>
      )}

      <section className={`relative mt-4 overflow-hidden rounded-[28px] p-6 shadow-lift sm:p-10 ${THEME_BG[p.theme]}`}>
        <div className="bg-grad-sun absolute -top-20 -right-16 h-64 w-64 rounded-full opacity-30 blur-3xl" aria-hidden="true" />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
          <div>
            <span className={`chip ${onDark ? "glass-dark" : "bg-white/25"}`}>
              {SPORT_LABEL[p.sport]} · {DIFFICULTY_LABEL[p.level]}
            </span>
            <h1 className="mt-4 text-[clamp(2rem,4.8vw,3.4rem)]">{p.title}</h1>
            {p.summary && <p className={`mt-3 max-w-[60ch] sm:text-lg ${onDark ? "text-white/80" : "opacity-85"}`}>{p.summary}</p>}
            <Link href={`/u/${p.creator.id}`} className="mt-5 inline-flex items-center gap-2.5 font-bold">
              <Avatar name={p.creator.name} size="sm" />
              {p.creator.name}
            </Link>
          </div>
          <div className={`rounded-2xl p-4 ${onDark ? "glass-dark" : "bg-white/25"}`}>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { icon: CalendarRange, label: "tuần", value: p.stats.weeks },
                { icon: Repeat, label: "buổi/tuần", value: p.stats.perWeek },
                { icon: Clock, label: "giờ tập", value: p.stats.hours },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex flex-col-reverse items-center">
                  <dt className="text-xs opacity-75">{label}</dt>
                  <dd className="text-2xl font-extrabold">{value.toLocaleString("vi-VN")}</dd>
                  <Icon className="h-4 w-4 opacity-75" aria-hidden="true" />
                </div>
              ))}
            </dl>
            <p className="mt-4 mb-1 text-[11px] font-bold opacity-75">Khối lượng từng tuần</p>
            <LoadChart loads={p.stats.loads} tone={THEME_CHART[p.theme]} height={52} linked />
          </div>
        </div>
      </section>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {p.structure.weeks.map((w, wi) => {
            const ws = weekStats(w);
            return (
              <section key={w.id} id={`tuan-${wi + 1}`} aria-label={`Tuần ${wi + 1}`} className="card scroll-mt-24 p-4 sm:p-5">
                <header className="flex flex-wrap items-center gap-2">
                  <span className="bg-grad-night grid h-9 min-w-9 place-items-center rounded-xl px-2 text-sm font-extrabold text-white">T{wi + 1}</span>
                  <h2 className="min-w-0 flex-1 text-lg">{w.focus || `Tuần ${wi + 1}`}</h2>
                  <span className="chip bg-surface text-ink">{ws.sessions} buổi</span>
                  <span className="chip bg-surface text-ink">{fmtMinutes(ws.minutes)}</span>
                </header>
                {/* The week at a glance: one cell per day */}
                <ol className="mt-3 grid grid-cols-7 gap-1" aria-label="Tổng quan tuần">
                  {w.days.map((day, d) => (
                    <li key={d} className={`flex min-h-12 flex-col items-center gap-1 rounded-lg p-1 ${day.length ? "bg-surface" : "border border-dashed border-line"}`}>
                      <span className="text-[10px] font-extrabold text-muted">{DAY_LABELS[d]}</span>
                      <span className="flex flex-wrap justify-center gap-0.5">
                        {day.map((s) => (
                          <SessionIcon key={s.id} type={s.type} size="sm" />
                        ))}
                      </span>
                    </li>
                  ))}
                </ol>
                <ul className="mt-4 space-y-3">
                  {w.days.map((day, d) =>
                    day.length === 0 ? null : (
                      <li key={d} className="flex gap-3">
                        <span className="w-14 shrink-0 pt-3 text-xs font-extrabold text-muted">{DAY_NAMES[d]}</span>
                        <div className="min-w-0 flex-1 space-y-2">
                          {day.map((s) => (
                            <SessionDetail key={s.id} s={s} />
                          ))}
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            );
          })}
        </div>

        <aside className="card p-5 lg:sticky lg:top-24">
          <p className="text-xs text-muted">Giá giáo án</p>
          <p className="text-3xl font-extrabold">{p.priceVnd ? vnd(p.priceVnd) : "Miễn phí"}</p>
          {p.mine ? (
            <div className="mt-4 space-y-2">
              <Link href={`/giao-an/${p.id}/sua`} className="btn btn-primary w-full">
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Sửa giáo án
              </Link>
              {p.published && (
                <Link href={`/kham-pha?giao-an=${p.id}#chia-se`} className="btn btn-secondary w-full">
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Chia sẻ lên Khám phá
                </Link>
              )}
            </div>
          ) : (
            <button type="button" disabled className="btn btn-primary mt-4 w-full">
              Bắt đầu tập
            </button>
          )}
          <p className="mt-3 text-xs text-muted">
            {p.mine
              ? "Học viên sẽ thấy đúng trang này khi bạn gửi link."
              : "Sắp có: mua giáo án, lịch tập hằng ngày và theo dõi tiến độ cùng huấn luyện viên."}
          </p>
        </aside>
      </div>
    </div>
  );
}
