import Link from "next/link";
import { CalendarCheck, Mountain, PenLine, Route, ShieldCheck, TrendingUp, type LucideIcon } from "lucide-react";
import { AchievementIcon } from "@/components/AchievementIcon";
import { Avatar } from "@/components/Avatar";
import { FeedList } from "@/components/FeedList";
import { FollowButton } from "@/components/FollowButton";
import { ProgramCard } from "@/components/program/ProgramCard";
import { km, num } from "@/lib/format";
import { GROUP_LABEL, type AchievementView, type ProfileStats } from "@/lib/services/achievements";
import type { PostView } from "@/lib/services/posts";
import type { ProgramSummary } from "@/lib/services/programs";
import type { PublicProfile } from "@/lib/services/users";

const fmtDay = (d: Date) => d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

function progressText(a: AchievementView) {
  if (!a.progress) return null;
  const { current, target } = a.progress;
  if (a.unit === "km") return `${km(current)} / ${km(target)}`;
  if (a.unit === "m") return `${num(current)} / ${num(target)} m`;
  return `${current}/${target} ${a.unit ?? ""}`.trim();
}

function AchievementCard({ a }: { a: AchievementView }) {
  const earned = a.earnedAt !== null;
  const p = a.progress;
  const pct = p ? Math.min(100, Math.round((p.current / p.target) * 100)) : 0;
  return (
    <li className={earned ? "card flex gap-4 p-4" : "flex gap-4 rounded-[1.25rem] border border-dashed border-line bg-surface/60 p-4"}>
      <AchievementIcon name={a.icon} tone={!earned ? "locked" : a.verified ? "verified" : "earned"} />
      <div className="min-w-0 flex-1">
        <p className={`font-bold ${earned ? "" : "text-muted"}`}>{a.name}</p>
        <p className="text-sm text-muted">{a.description}</p>
        {earned ? (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted">Đạt ngày {fmtDay(a.earnedAt!)}</span>
            {a.verified ? (
              <span className="chip bg-green-soft text-green-deep">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Đã xác minh
              </span>
            ) : (
              <span className="chip bg-orange-soft text-orange-deep">Tự ghi nhận</span>
            )}
          </p>
        ) : (
          p &&
          p.current > 0 && (
            <div className="mt-2">
              <div
                role="progressbar"
                aria-label={`Tiến độ ${a.name}`}
                aria-valuemin={0}
                aria-valuemax={p.target}
                aria-valuenow={p.current}
                className="h-2 overflow-hidden rounded-full bg-line"
              >
                <div className="bg-grad-brand h-full rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs font-semibold text-muted">{progressText(a)}</p>
            </div>
          )
        )}
      </div>
    </li>
  );
}

type Props = {
  profile: PublicProfile;
  stats: ProfileStats;
  /** For your own profile: every achievement. For someone else's: earned ones only. */
  achievements: AchievementView[];
  totalAchievements: number;
  posts: { posts: PostView[]; nextCursor: string | null };
  /** Programs to show: published ones for others, all of your own (drafts included) for you. */
  programs: ProgramSummary[];
};

export function ProfileView({ profile: u, stats, achievements, totalAchievements, posts, programs }: Props) {
  const earned = achievements.filter((a) => a.earnedAt).length;
  const groups = (Object.keys(GROUP_LABEL) as AchievementView["group"][])
    .map((g) => ({
      group: g,
      items: achievements.filter((a) => a.group === g).sort((a, b) => Number(Boolean(b.earnedAt)) - Number(Boolean(a.earnedAt))),
    }))
    .filter((g) => g.items.length > 0);

  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: Mountain, label: "Đỉnh đã lên", value: num(stats.peaks) },
    { icon: Route, label: "Quãng đường", value: km(stats.distanceKm) },
    { icon: TrendingUp, label: "Leo cao", value: `${num(stats.elevationGain)} m` },
    { icon: CalendarCheck, label: "Chuyến đặt qua Lối Mòn", value: num(stats.trips) },
  ];

  return (
    <div className="pt-5">
      <section className="card overflow-hidden">
        <div className="bg-grad-night relative h-32 overflow-hidden sm:h-44">
          <div className="bg-grad-brand absolute -top-20 left-1/4 h-60 w-60 rounded-full opacity-35 blur-3xl" aria-hidden="true" />
          <div className="bg-grad-sun absolute -right-16 -bottom-24 h-56 w-56 rounded-full opacity-30 blur-3xl" aria-hidden="true" />
        </div>
        <div className="px-5 pb-6 sm:px-8">
          <div className="relative z-10 -mt-12 flex flex-wrap items-end justify-between gap-4">
            <Avatar name={u.name} size="xl" ring />
            {u.isMe ? (
              <Link href="/kham-pha#chia-se" className="btn btn-primary">
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Chia sẻ chuyến đi
              </Link>
            ) : (
              <FollowButton userId={u.id} following={u.following} size="md" refresh />
            )}
          </div>
          <h1 className="mt-4 text-[clamp(1.9rem,4.5vw,2.8rem)]">{u.name}</h1>
          {u.bio && <p className="mt-1 text-muted">{u.bio}</p>}
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {[
              [u.counts.posts, "bài chia sẻ"],
              [u.counts.followers, "người theo dõi"],
              [u.counts.following, "đang theo dõi"],
            ].map(([n, label]) => (
              <div key={label} className="flex items-baseline gap-1.5">
                <dt className="sr-only">{label}</dt>
                <dd className="text-lg font-extrabold">{num(n as number)}</dd>
                <span className="text-muted">{label}</span>
              </div>
            ))}
            <div className="text-muted">
              Tham gia tháng {u.createdAt.toLocaleDateString("vi-VN", { month: "numeric", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })}
            </div>
          </dl>
        </div>
      </section>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map(({ icon: Icon, label, value }, i) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${i === 0 ? "bg-grad-sun text-orange-ink shadow-sun" : "bg-orange-soft text-orange-deep"}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <dt className="truncate text-xs text-muted">{label}</dt>
              <dd className="text-lg font-extrabold">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      {(programs.length > 0 || u.isMe) && (
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">{programs.length} giáo án</p>
              <h2 className="mt-2 text-2xl">{u.isMe ? "Giáo án của tôi" : `Giáo án của ${u.name}`}</h2>
            </div>
            {u.isMe && (
              <Link href="/giao-an/tao" className="btn btn-secondary btn-sm">
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Tạo giáo án
              </Link>
            )}
          </div>
          {programs.length === 0 ? (
            <p className="card mt-6 p-6 text-muted">Soạn giáo án bằng kéo thả rồi gửi link cho học viên.</p>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {programs.map((p) => (
                <ProgramCard key={p.id} program={p} href={u.isMe ? `/giao-an/${p.id}/sua` : undefined} />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">
              Đã đạt {earned}/{totalAchievements}
            </p>
            <h2 className="mt-2 text-2xl">Thành tựu</h2>
          </div>
          <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="bg-grad-brand h-full rounded-full" style={{ width: `${Math.round((earned / Math.max(1, totalAchievements)) * 100)}%` }} />
          </div>
        </div>
        {u.isMe && (
          <p className="mt-3 max-w-[64ch] text-sm text-muted">
            Tính từ các bài chia sẻ có track GPS. &ldquo;Đã xác minh&rdquo; nghĩa là chuyến đi gắn với một tour đặt qua Lối Mòn và đơn vị tổ chức
            đã xác nhận.
          </p>
        )}
        {achievements.length === 0 ? (
          <p className="card mt-6 p-6 text-muted">Chưa có thành tựu nào.</p>
        ) : (
          groups.map(({ group, items }) => (
            <div key={group} className="mt-8">
              <h3 className="mb-3 text-sm text-muted">{GROUP_LABEL[group]}</h3>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((a) => (
                  <AchievementCard key={a.code} a={a} />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <section className="mx-auto mt-14 max-w-[680px]">
        <h2 className="mb-6 text-2xl">{u.isMe ? "Bài chia sẻ của tôi" : `Bài chia sẻ của ${u.name}`}</h2>
        <FeedList
          initial={posts.posts}
          nextCursor={posts.nextCursor}
          filter={{ author: u.id }}
          empty={
            u.isMe ? (
              <div className="card p-8">
                <p className="text-muted">Bạn chưa chia sẻ chuyến đi nào. Đăng track GPS sau chuyến đi để mở khóa thành tựu.</p>
                <Link href="/kham-pha#chia-se" className="btn btn-primary mt-4">
                  Chia sẻ chuyến đi
                </Link>
              </div>
            ) : (
              <p className="card p-8 text-muted">{u.name} chưa chia sẻ chuyến đi nào.</p>
            )
          }
        />
      </section>
    </div>
  );
}
