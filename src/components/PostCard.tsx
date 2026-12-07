// No server-only imports: rendered by server pages and by the client-side feed alike.
import Image from "next/image";
import Link from "next/link";
import { Clock, Flag, Lock, MapPin, Route, ShieldCheck, TrendingUp } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { LikeButton } from "@/components/LikeButton";
import { TrackMap } from "@/components/TrackMap";
import { AttachedProgramCard } from "@/components/program/AttachedProgramCard";
import { durationMin, km, num, relativeDay } from "@/lib/format";
import type { PostView } from "@/lib/services/posts";

function Photos({ photos }: { photos: PostView["photos"] }) {
  if (photos.length === 0) return null;
  const credits = [...new Set(photos.map((p) => p.credit).filter(Boolean))];
  const [first, ...rest] = photos;
  return (
    <figure className="mt-4">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface">
        <Image src={first.url} alt={first.alt} fill sizes="(min-width: 768px) 680px, 100vw" className="object-cover" />
      </div>
      {rest.length > 0 && (
        <div className={`mt-2 grid gap-2 ${rest.length === 1 ? "grid-cols-1" : rest.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
          {rest.map((p) => (
            <div key={p.url} className={`relative overflow-hidden rounded-xl bg-surface ${rest.length === 1 ? "aspect-video" : "aspect-square"}`}>
              <Image src={p.url} alt={p.alt} fill sizes="(min-width: 768px) 230px, 33vw" className="object-cover" />
            </div>
          ))}
        </div>
      )}
      {credits.length > 0 && <figcaption className="mt-1.5 text-xs text-muted">Ảnh: {credits.join(", ")}</figcaption>}
    </figure>
  );
}

export function PostCard({ post: p, showTour = true }: { post: PostView; showTour?: boolean }) {
  const where = p.tour ?? (p.place ? { slug: null, title: p.place.name } : null);
  const stats = p.track
    ? [
        { icon: Route, label: "Quãng đường", value: km(p.track.distanceKm) },
        { icon: TrendingUp, label: "Leo cao", value: `${num(p.track.elevationGain)} m` },
        ...(p.track.durationMin > 0 ? [{ icon: Clock, label: "Thời gian", value: durationMin(p.track.durationMin) }] : []),
      ]
    : [];

  return (
    <article className="card p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Link href={`/u/${p.author.id}`} className="shrink-0" aria-label={`Trang của ${p.author.name}`}>
          <Avatar name={p.author.name} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">
            <Link href={`/u/${p.author.id}`} className="hover:text-green-deep">
              {p.author.name}
            </Link>
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <time dateTime={p.createdAt}>{relativeDay(new Date(p.createdAt))}</time>
            {showTour && where && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-orange" aria-hidden="true" />
                {where.slug ? (
                  <Link href={`/tour/${where.slug}`} className="font-medium hover:text-ink">
                    {where.title}
                  </Link>
                ) : (
                  where.title
                )}
              </span>
            )}
          </p>
        </div>
        {!p.mine && !p.author.following && <FollowButton userId={p.author.id} following={false} />}
      </header>

      {(p.visibility === "private" || p.verified) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {p.verified && (
            <span className="chip bg-green-soft text-green-deep">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Đi cùng tour đặt qua Lối Mòn
            </span>
          )}
          {p.visibility === "private" && (
            <span className="chip bg-surface text-muted">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Chỉ mình tôi
            </span>
          )}
        </div>
      )}

      {p.text && <p className="mt-3 whitespace-pre-line">{p.text}</p>}
      <Photos photos={p.photos} />
      {p.program && <AttachedProgramCard program={p.program} />}

      {p.track && (
        <div className="mt-4">
          <div className="flex flex-wrap items-stretch gap-2">
            <dl className="contents">
              {stats.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex min-w-[6.5rem] flex-1 items-center gap-2.5 rounded-xl bg-surface px-3 py-2">
                  <Icon className="h-4 w-4 shrink-0 text-orange" aria-hidden="true" />
                  <div>
                    <dt className="text-[11px] text-muted">{label}</dt>
                    <dd className="text-sm font-extrabold">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            {p.track.summitReached && (
              <span className="bg-grad-sun flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-orange-ink shadow-sun">
                <Flag className="h-4 w-4" aria-hidden="true" />
                {p.place ? `Đỉnh ${p.place.name}` : "Lên tới đỉnh"}
              </span>
            )}
          </div>
          {p.track.line && (
            <div className="mt-3">
              <TrackMap line={p.track.line} label={`Bản đồ đường đi ${km(p.track.distanceKm)} của ${p.author.name}`} />
            </div>
          )}
        </div>
      )}

      <footer className="mt-4 flex flex-wrap items-start gap-3 border-t border-line pt-3">
        <LikeButton postId={p.id} liked={p.liked} likes={p.likes} />
        {p.mine && (
          <div className="ml-auto">
            <ActionButton
              endpoint={`/api/posts/${p.id}`}
              method="DELETE"
              label="Xóa bài"
              question="Xóa bài này và ảnh của nó?"
              confirmLabel="Xóa"
              tone="quiet"
            />
          </div>
        )}
      </footer>
    </article>
  );
}
