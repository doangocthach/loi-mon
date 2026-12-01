// No server-only imports: rendered by server pages and by the client-side feed alike.
import Image from "next/image";
import Link from "next/link";
import { Flag, Lock, ShieldCheck } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { Avatar } from "@/components/Avatar";
import { LikeButton } from "@/components/LikeButton";
import { TrackMap } from "@/components/TrackMap";
import { durationMin, km, num, relativeDay } from "@/lib/format";
import type { PostView } from "@/lib/services/posts";

function Photos({ photos }: { photos: PostView["photos"] }) {
  if (photos.length === 0) return null;
  const credits = [...new Set(photos.map((p) => p.credit).filter(Boolean))];
  const [first, ...rest] = photos;
  return (
    <figure className="mt-4">
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-surface">
        <Image src={first.url} alt={first.alt} fill sizes="(min-width: 768px) 680px, 100vw" className="object-cover" />
      </div>
      {rest.length > 0 && (
        <div className={`mt-2 grid gap-2 ${rest.length === 1 ? "grid-cols-1" : rest.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
          {rest.map((p) => (
            <div key={p.url} className={`relative overflow-hidden rounded-2xl bg-surface ${rest.length === 1 ? "aspect-video" : "aspect-square"}`}>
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
  return (
    <article className="border-b border-line pb-8 last:border-b-0">
      <header className="flex items-center gap-3">
        <Avatar name={p.author.name} />
        <div className="min-w-0">
          <p className="font-semibold">{p.author.name}</p>
          <p className="text-xs text-muted">
            <time dateTime={p.createdAt}>{relativeDay(new Date(p.createdAt))}</time>
            {showTour && where && (
              <>
                {" · "}
                {where.slug ? (
                  <Link href={`/tour/${where.slug}`} className="hover:text-ink">
                    {where.title}
                  </Link>
                ) : (
                  where.title
                )}
              </>
            )}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap justify-end gap-1.5">
          {p.visibility === "private" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Chỉ mình tôi
            </span>
          )}
          {p.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2.5 py-1 text-xs font-semibold text-green-deep">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Đi cùng tour đặt qua Lối Mòn
            </span>
          )}
        </div>
      </header>

      {p.text && <p className="mt-3 whitespace-pre-line">{p.text}</p>}
      <Photos photos={p.photos} />

      {p.track && (
        <div className="mt-4">
          <dl className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {[
              ["Quãng đường", km(p.track.distanceKm)],
              ["Leo cao", `${num(p.track.elevationGain)} m`],
              ...(p.track.durationMin > 0 ? [["Thời gian", durationMin(p.track.durationMin)]] : []),
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
            {p.track.summitReached && (
              <span className="flex items-center gap-1.5 rounded-full bg-orange-soft px-3 py-1 text-xs font-semibold text-orange-deep">
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {p.place ? `Lên tới đỉnh ${p.place.name}` : "Đã lên tới đỉnh"}
              </span>
            )}
          </dl>
          {p.track.line && (
            <div className="mt-4">
              <TrackMap line={p.track.line} label={`Bản đồ đường đi ${km(p.track.distanceKm)} của ${p.author.name}`} />
            </div>
          )}
        </div>
      )}

      <footer className="mt-4 flex flex-wrap items-start gap-3">
        <LikeButton postId={p.id} liked={p.liked} likes={p.likes} />
        {p.mine && (
          <ActionButton
            endpoint={`/api/posts/${p.id}`}
            method="DELETE"
            label="Xóa bài"
            question="Xóa bài này và ảnh của nó?"
            confirmLabel="Xóa"
            tone="quiet"
          />
        )}
      </footer>
    </article>
  );
}
