import Image from "next/image";
import Link from "next/link";
import { Flag } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { km, relativeDay } from "@/lib/format";
import type { PostView } from "@/lib/services/posts";

/** Photo-first card linking into Khám phá; used on the home page. */
export function PostTeaser({ post: p }: { post: PostView }) {
  const photo = p.photos[0];
  return (
    <Link href={`/u/${p.author.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-night shadow-card">
      {photo && (
        <Image
          src={photo.url}
          alt={photo.alt}
          fill
          sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 80vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-night/90 via-night/10 to-night/55" aria-hidden="true" />
      <div className="absolute top-3 left-3 right-3 flex items-center gap-2">
        <Avatar name={p.author.name} size="sm" />
        <span className="min-w-0 text-sm font-semibold text-white drop-shadow">
          {p.author.name}
          <span className="block text-xs font-normal text-white/70">{relativeDay(new Date(p.createdAt))}</span>
        </span>
      </div>
      <div className="absolute inset-x-3 bottom-3 text-white">
        {p.place && (
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <Flag className="h-4 w-4 text-amber" aria-hidden="true" />
            {p.place.name}
          </p>
        )}
        <p className="mt-1 line-clamp-2 text-sm text-white/85">{p.text}</p>
        {p.track && (
          <p className="mt-2 flex gap-1.5">
            <span className="chip glass-dark">{km(p.track.distanceKm)}</span>
            <span className="chip glass-dark">+{p.track.elevationGain} m</span>
          </p>
        )}
      </div>
    </Link>
  );
}
