import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CalendarCheck, Mountain, Route, ShieldCheck, TrendingUp } from "lucide-react";
import { AchievementIcon } from "@/components/AchievementIcon";
import { Avatar } from "@/components/Avatar";
import { FeedList } from "@/components/FeedList";
import { getCurrentUser } from "@/lib/current-user";
import { km, num } from "@/lib/format";
import { getProfile, GROUP_LABEL, type AchievementView } from "@/lib/services/achievements";
import { listPosts } from "@/lib/services/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hồ sơ" };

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
    <li className={`flex gap-4 rounded-3xl border p-4 ${earned ? "border-line" : "border-dashed border-line"}`}>
      <AchievementIcon name={a.icon} earned={earned} />
      <div className="min-w-0 flex-1">
        <p className={`font-semibold ${earned ? "" : "text-muted"}`}>{a.name}</p>
        <p className="text-sm text-muted">{a.description}</p>
        {earned ? (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="text-muted">Đạt ngày {fmtDay(a.earnedAt!)}</span>
            {a.verified ? (
              <span className="inline-flex items-center gap-1 font-semibold text-green-deep">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Đã xác minh
              </span>
            ) : (
              <span className="text-muted">Tự ghi nhận</span>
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
                className="h-1.5 overflow-hidden rounded-full bg-surface"
              >
                <div className="h-full rounded-full bg-green" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">{progressText(a)}</p>
            </div>
          )
        )}
      </div>
    </li>
  );
}

export default async function ProfilePage() {
  const me = await getCurrentUser();
  const [{ user, stats, achievements }, posts] = await Promise.all([
    getProfile(me.id),
    listPosts({ viewerId: me.id, authorId: me.id }),
  ]);
  const earned = achievements.filter((a) => a.earnedAt);
  const groups = (Object.keys(GROUP_LABEL) as AchievementView["group"][])
    .map((g) => ({ group: g, items: achievements.filter((a) => a.group === g) }))
    .filter((g) => g.items.length > 0);

  const facts = [
    { icon: Mountain, label: "Đỉnh đã lên", value: num(stats.peaks) },
    { icon: Route, label: "Quãng đường", value: km(stats.distanceKm) },
    { icon: TrendingUp, label: "Leo cao", value: `${num(stats.elevationGain)} m` },
    { icon: BookOpen, label: "Nhật ký", value: num(stats.posts) },
    { icon: CalendarCheck, label: "Chuyến đặt qua Lối Mòn", value: num(stats.trips) },
  ];

  return (
    <div className="pt-10">
      <header className="flex items-center gap-4">
        <Avatar name={user.name} size="lg" />
        <div>
          <h1 className="text-[clamp(1.8rem,4.5vw,2.8rem)]">{user.name}</h1>
          <p className="text-sm text-muted">
            Tham gia tháng {user.createdAt.toLocaleDateString("vi-VN", { month: "numeric", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })}
          </p>
        </div>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-line sm:grid-cols-3 lg:grid-cols-5">
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-surface p-4 last:col-span-2 sm:last:col-span-1">
            <Icon className="h-5 w-5 text-orange" aria-hidden="true" />
            <dt className="mt-3 text-xs text-muted">{label}</dt>
            <dd className="text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl">Thành tựu</h2>
          <p className="text-sm text-muted">
            Đã đạt {earned.length}/{achievements.length}
          </p>
        </div>
        <p className="mt-2 max-w-[62ch] text-sm text-muted">
          Thành tựu tính từ nhật ký có track GPS. &ldquo;Đã xác minh&rdquo; nghĩa là chuyến đi gắn với một tour đặt qua Lối Mòn và đã
          được đơn vị tổ chức xác nhận.
        </p>
        {groups.map(({ group, items }) => (
          <div key={group} className="mt-8">
            <h3 className="mb-3 text-base text-muted">{GROUP_LABEL[group]}</h3>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[...items]
                .sort((a, b) => Number(Boolean(b.earnedAt)) - Number(Boolean(a.earnedAt)))
                .map((a) => (
                  <AchievementCard key={a.code} a={a} />
                ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mx-auto mt-14 max-w-[680px]">
        <h2 className="mb-6 text-2xl">Nhật ký của tôi</h2>
        <FeedList
          initial={posts.posts}
          nextCursor={posts.nextCursor}
          filter={{ author: me.id }}
          empty={
            <div className="rounded-3xl bg-surface p-8">
              <p className="text-muted">Bạn chưa viết nhật ký nào. Đăng track GPS sau chuyến đi để mở khóa thành tựu.</p>
              <Link href="/nhat-ky#viet" className="mt-4 inline-flex rounded-full bg-green px-6 py-3 font-semibold text-green-ink hover:brightness-95">
                Viết nhật ký
              </Link>
            </div>
          }
        />
      </section>
    </div>
  );
}
