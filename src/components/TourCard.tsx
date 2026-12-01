import Image from "next/image";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { duration, formatShortDate, num, vnd } from "@/lib/format";
import type { TourSummary } from "@/lib/services/listings";

const FEW_SEATS = 4;

export function TourCard({ tour: t }: { tour: TourSummary }) {
  const next = t.nextDeparture;
  return (
    <article className="group">
      <Link href={`/tour/${t.slug}`} className="block rounded-[20px]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-surface">
          {t.cover && (
            <Image
              src={t.cover.url}
              alt={t.cover.alt}
              fill
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
          <div className="absolute top-3 left-3">
            <DifficultyBadge level={t.attributes.difficulty} onImage />
          </div>
          {next && next.left <= FEW_SEATS && (
            <span className="absolute top-3 right-3 rounded-full bg-orange px-2.5 py-1 text-xs font-semibold text-orange-ink">
              Còn {next.left} chỗ
            </span>
          )}
        </div>
        <div className="mt-3.5 flex items-baseline justify-between gap-3">
          <h3 className="text-lg group-hover:text-green-deep">{t.title}</h3>
          <span className="shrink-0 text-sm text-muted">{num(t.place.altitude)} m</span>
        </div>
        <p className="mt-0.5 text-sm text-muted">
          {t.place.region}, {duration(t.attributes.days)}, {t.attributes.distanceKm} km
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p>
            <b className="text-lg font-bold">{vnd(t.basePrice)}</b>
            <span className="text-sm text-muted"> / người</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm">
            <CalendarDays className="h-4 w-4 text-orange" aria-hidden="true" />
            {next ? formatShortDate(next.date) : <span className="text-muted">Hết chỗ</span>}
          </p>
        </div>
      </Link>
    </article>
  );
}
