import Image from "next/image";
import type { Photo } from "@/lib/services/listings";

/** One large photo and up to two smaller ones, with photographer credits underneath. */
export function Gallery({ photos }: { photos: Photo[] }) {
  if (photos.length === 0) return null;
  const [main, ...rest] = photos;
  const side = rest.slice(0, 2);
  const credits = [...new Map(photos.filter((p) => p.credit).map((p) => [p.credit, p])).values()];

  return (
    <figure>
      <div className={`grid gap-2 ${side.length ? "md:h-[460px] md:grid-cols-[2fr_1fr] md:grid-rows-2" : "md:h-[460px]"}`}>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-surface md:row-span-2 md:aspect-auto">
          <Image src={main.url} alt={main.alt} fill preload sizes="(min-width: 768px) 66vw, 100vw" className="object-cover" />
        </div>
        {side.length > 0 && (
          <div className="grid grid-cols-2 gap-2 md:contents">
            {side.map((p) => (
              <div key={p.url} className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-surface md:aspect-auto">
                <Image src={p.url} alt={p.alt} fill sizes="(min-width: 768px) 33vw, 50vw" className="object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
      {credits.length > 0 && (
        <figcaption className="mt-2 text-xs text-muted">
          Ảnh:{" "}
          {credits.map((p, i) => (
            <span key={p.credit}>
              {i > 0 && ", "}
              {p.creditUrl ? (
                <a href={p.creditUrl} className="underline-offset-2 hover:underline" target="_blank" rel="noreferrer">
                  {p.credit}
                </a>
              ) : (
                p.credit
              )}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
