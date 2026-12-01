import { db } from "@/lib/db";
import { todayVN } from "@/lib/format";
import { parseTourAttributes, type Difficulty, type TourAttributes } from "@/lib/types";

export const TOUR_SORTS = ["suggested", "price", "altitude", "distance"] as const;
export type TourSort = (typeof TOUR_SORTS)[number];

export type Departure = { id: string; date: Date; price: number; capacity: number; left: number };

export type Photo = { url: string; alt: string; credit: string | null; creditUrl: string | null };

export type TourSummary = {
  slug: string;
  cover: Photo | null;
  title: string;
  basePrice: number;
  attributes: TourAttributes;
  place: { slug: string; name: string; region: string; altitude: number };
  providerName: string;
  nextDeparture: Departure | null;
  postCount: number;
};

const toDeparture = (i: { id: string; date: Date; price: number; capacity: number; booked: number }): Departure => ({
  id: i.id,
  date: i.date,
  price: i.price,
  capacity: i.capacity,
  left: Math.max(0, i.capacity - i.booked),
});

export const toPhoto = (p: { url: string; alt: string; credit?: string | null; creditUrl?: string | null }): Photo => ({
  url: p.url,
  alt: p.alt,
  credit: p.credit ?? null,
  creditUrl: p.creditUrl ?? null,
});

export function parseSort(v: unknown): TourSort {
  return TOUR_SORTS.includes(v as TourSort) ? (v as TourSort) : "suggested";
}
export function parseDifficulty(v: unknown): Difficulty | null {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 ? n : null;
}

export async function listTours(opts: { difficulty?: Difficulty | null; sort?: TourSort } = {}): Promise<TourSummary[]> {
  const rows = await db.listing.findMany({
    where: { type: "tour", published: true },
    include: {
      place: true,
      provider: { select: { name: true } },
      photos: { orderBy: { order: "asc" }, take: 1 },
      inventory: { where: { date: { gte: todayVN() } }, orderBy: { date: "asc" } },
      _count: { select: { posts: { where: { visibility: "public" } } } },
    },
  });

  // Difficulty lives in JSON attributes, so filtering happens here.
  // Fine for a catalog of hundreds; promote to a column if it grows past that.
  let tours: TourSummary[] = rows
    .map((r) => {
      const open = r.inventory.map(toDeparture).find((d) => d.left > 0) ?? null;
      return {
        slug: r.slug,
        cover: r.photos[0] ? toPhoto(r.photos[0]) : null,
        title: r.title,
        basePrice: r.basePrice,
        attributes: parseTourAttributes(r.attributes),
        place: { slug: r.place.slug, name: r.place.name, region: r.place.region, altitude: r.place.altitude },
        providerName: r.provider.name,
        nextDeparture: open,
        postCount: r._count.posts,
      };
    })
    .filter((t) => !opts.difficulty || t.attributes.difficulty === opts.difficulty);

  const byNext = (t: TourSummary) => t.nextDeparture?.date.getTime() ?? Number.MAX_SAFE_INTEGER;
  const sorters: Record<TourSort, (a: TourSummary, b: TourSummary) => number> = {
    suggested: (a, b) => byNext(a) - byNext(b) || b.postCount - a.postCount,
    price: (a, b) => a.basePrice - b.basePrice,
    altitude: (a, b) => b.place.altitude - a.place.altitude,
    distance: (a, b) => a.attributes.distanceKm - b.attributes.distanceKm,
  };
  tours = tours.sort(sorters[opts.sort ?? "suggested"]);
  return tours;
}

export async function getTour(slug: string) {
  const r = await db.listing.findFirst({
    where: { slug, type: "tour", published: true },
    include: {
      place: true,
      provider: true,
      photos: { orderBy: { order: "asc" } },
      inventory: { where: { date: { gte: todayVN() } }, orderBy: { date: "asc" } },
      posts: {
        where: { visibility: "public" },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { name: true } },
          photos: { orderBy: { order: "asc" } },
          track: { select: { distanceKm: true, elevationGain: true, durationMin: true, summitReached: true } },
          _count: { select: { likes: true } },
        },
      },
    },
  });
  if (!r) return null;
  return {
    slug: r.slug,
    title: r.title,
    description: r.description,
    basePrice: r.basePrice,
    attributes: parseTourAttributes(r.attributes),
    photos: r.photos.map(toPhoto),
    place: r.place,
    provider: {
      name: r.provider.name,
      verified: r.provider.verified,
      licenseNumber: r.provider.licenseNumber,
    },
    departures: r.inventory.map(toDeparture),
    posts: r.posts.map((p) => ({
      id: p.id,
      text: p.text,
      createdAt: p.createdAt,
      author: p.user.name,
      photos: p.photos.map(toPhoto),
      track: p.track,
      likes: p._count.likes,
    })),
  };
}

export type TourDetail = NonNullable<Awaited<ReturnType<typeof getTour>>>;
