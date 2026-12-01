import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, MapPin, Mountain, Route } from "lucide-react";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { duration, formatShortDate, num, vnd } from "@/lib/format";
import type { TourSummary } from "@/lib/services/listings";

const FEW_SEATS = 4;

export function TourCard({ tour: t }: { tour: TourSummary }) {
  const next = t.nextDeparture;
  return (
    <article className="group card overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/tour/${t.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-surface">
          {t.cover && (
            <Image
              src={t.cover.url}
              alt={t.cover.alt}
              fill
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-night/75 via-night/5 to-transparent" aria-hidden="true" />
          <div className="absolute top-3 left-3">
            <DifficultyBadge level={t.attributes.difficulty} onImage />
          </div>
          {next && next.left <= FEW_SEATS && (
            <span className="chip bg-grad-sun absolute top-3 right-3 text-orange-ink shadow-sun">Còn {next.left} chỗ</span>
          )}
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
            <span className="flex items-center gap-1.5 text-sm font-semibold drop-shadow">
              <MapPin className="h-4 w-4 text-amber" aria-hidden="true" />
              {t.place.region}
            </span>
            <span className="chip glass-dark">
              <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
              {num(t.place.altitude)} m
            </span>
          </div>
        </div>

        <div className="p-4">
          <h3 className="text-lg transition-colors group-hover:text-green-deep">{t.title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {duration(t.attributes.days)}
            </span>
            <span className="flex items-center gap-1">
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              {t.attributes.distanceKm} km
            </span>
          </p>
          <div className="mt-4 flex items-end justify-between gap-3 border-t border-dashed border-line pt-3">
            <p className="leading-tight">
              <span className="block text-xs text-muted">Từ</span>
              <b className="text-xl font-extrabold">{vnd(t.basePrice)}</b>
            </p>
            <p className="chip bg-surface text-ink">
              <CalendarDays className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
              {next ? formatShortDate(next.date) : <span className="text-muted">Hết chỗ</span>}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
