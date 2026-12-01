import { db } from "@/lib/db";
import { badInput, notFound } from "@/lib/errors";
import { todayVN } from "@/lib/format";
import { toPhoto, type Photo } from "@/lib/services/listings";
import { deleteUploads, readUploadText, verifyUpload } from "@/lib/storage";
import { parseGpx, trackStats, type LineString } from "@/lib/tracks";
import { MAX_PHOTOS_PER_POST, MAX_POST_TEXT } from "@/lib/uploads";
import { oneOf, optionalId } from "@/lib/validate";
import type { Prisma } from "@/generated/prisma/client";

export type PostView = {
  id: string;
  text: string;
  /** ISO string, so the same shape works in server pages, client components and the JSON API. */
  createdAt: string;
  visibility: "public" | "private";
  author: { id: string; name: string };
  mine: boolean;
  photos: Photo[];
  track: {
    distanceKm: number;
    elevationGain: number;
    durationMin: number;
    summitReached: boolean;
    line: LineString | null;
  } | null;
  tour: { slug: string; title: string } | null;
  place: { name: string; altitude: number } | null;
  /** Linked to a confirmed booking for a tour at the same place. */
  verified: boolean;
  likes: number;
  liked: boolean;
};

const include = (viewerId: string) =>
  ({
    user: { select: { id: true, name: true } },
    photos: { orderBy: { order: "asc" } },
    track: true,
    listing: { select: { slug: true, title: true } },
    place: { select: { name: true, altitude: true } },
    booking: { select: { status: true, items: { select: { inventory: { select: { listing: { select: { placeId: true } } } } } } } },
    likes: { where: { userId: viewerId }, select: { userId: true } },
    _count: { select: { likes: true } },
  }) satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: ReturnType<typeof include> }>;

function isLine(v: unknown): v is LineString {
  const l = v as LineString | null;
  return l?.type === "LineString" && Array.isArray(l.coordinates) && l.coordinates.length >= 2;
}

/** A post counts as verified when it is tied to a confirmed booking for a tour at the post's place. */
export function isVerifiedPost(p: {
  placeId: string | null;
  booking: { status: string; items: { inventory: { listing: { placeId: string } } }[] } | null;
}) {
  return Boolean(
    p.placeId && p.booking?.status === "confirmed" && p.booking.items.some((i) => i.inventory.listing.placeId === p.placeId),
  );
}

function toView(p: PostRow, viewerId: string): PostView {
  return {
    id: p.id,
    text: p.text,
    createdAt: p.createdAt.toISOString(),
    visibility: p.visibility,
    author: p.user,
    mine: p.userId === viewerId,
    photos: p.photos.map(toPhoto),
    track: p.track && {
      distanceKm: p.track.distanceKm,
      elevationGain: p.track.elevationGain,
      durationMin: p.track.durationMin,
      summitReached: p.track.summitReached,
      line: isLine(p.track.line) ? p.track.line : null,
    },
    tour: p.listing,
    place: p.place,
    verified: isVerifiedPost(p),
    likes: p._count.likes,
    liked: p.likes.length > 0,
  };
}

const visibleTo = (viewerId: string): Prisma.PostWhereInput => ({
  OR: [{ visibility: "public" }, { userId: viewerId }],
});

// Cursor = "<createdAt ISO>_<id>" of the last post on the previous page.
const encodeCursor = (p: { createdAt: Date; id: string }) => `${p.createdAt.toISOString()}_${p.id}`;
function decodeCursor(c: string | null | undefined): Prisma.PostWhereInput | null {
  const m = c ? /^(\d{4}-\d{2}-\d{2}T[\d:.]+Z)_([\w-]+)$/.exec(c) : null;
  if (!m) return null;
  const at = new Date(m[1]);
  return { OR: [{ createdAt: { lt: at } }, { createdAt: at, id: { lt: m[2] } }] };
}

export async function listPosts(opts: {
  viewerId: string;
  cursor?: string | null;
  limit?: number;
  listingId?: string;
  authorId?: string;
}): Promise<{ posts: PostView[]; nextCursor: string | null }> {
  const limit = Math.min(Math.max(opts.limit ?? 10, 1), 30);
  const after = decodeCursor(opts.cursor);
  const rows = await db.post.findMany({
    where: {
      AND: [
        visibleTo(opts.viewerId),
        ...(after ? [after] : []),
        ...(opts.listingId ? [{ listingId: opts.listingId }] : []),
        ...(opts.authorId ? [{ userId: opts.authorId }] : []),
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    include: include(opts.viewerId),
  });
  const page = rows.slice(0, limit);
  return {
    posts: page.map((p) => toView(p, opts.viewerId)),
    nextCursor: rows.length > limit ? encodeCursor(page[page.length - 1]) : null,
  };
}

export async function getPost(viewerId: string, postId: string): Promise<PostView> {
  const p = await db.post.findFirst({ where: { id: postId, ...visibleTo(viewerId) }, include: include(viewerId) });
  if (!p) throw notFound("Không tìm thấy bài này.");
  return toView(p, viewerId);
}

export async function createPost(userId: string, input: Record<string, unknown>): Promise<PostView> {
  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (text.length > MAX_POST_TEXT) throw badInput(`Bài viết dài quá ${MAX_POST_TEXT} ký tự.`);
  const visibility = oneOf(input.visibility, ["public", "private"] as const, "public");

  const photosIn: unknown[] = Array.isArray(input.photos) ? input.photos : [];
  if (photosIn.length > MAX_PHOTOS_PER_POST) throw badInput(`Mỗi bài tối đa ${MAX_PHOTOS_PER_POST} ảnh.`);
  const photos = await Promise.all(
    photosIn.map(async (raw, order) => {
      const p = (raw ?? {}) as { url?: unknown; alt?: unknown };
      return {
        url: await verifyUpload(userId, p.url, "photo"),
        alt: typeof p.alt === "string" ? p.alt.trim().slice(0, 200) : "",
        order,
      };
    }),
  );
  const gpxUrl = input.gpxUrl ? await verifyUpload(userId, input.gpxUrl, "gpx") : null;
  if (!text && photos.length === 0 && !gpxUrl) throw badInput("Viết vài dòng, thêm ảnh hoặc file GPX.");

  const tourSlug = optionalId(input.tour, "tour");
  const listing = tourSlug
    ? await db.listing.findFirst({ where: { slug: tourSlug, published: true }, select: { id: true, placeId: true } })
    : null;
  if (tourSlug && !listing) throw notFound("Không tìm thấy tour đã chọn.");

  let placeId = listing?.placeId ?? null;
  let track: Prisma.TrackCreateWithoutPostInput | undefined;
  if (gpxUrl) {
    const segments = parseGpx(await readUploadText(userId, gpxUrl, "gpx"));
    const peaks = await db.place.findMany({ where: { kind: "peak" }, select: { id: true, lat: true, lng: true } });
    const stats = trackStats(segments, peaks);
    // No tour attached: the post belongs to whichever peak the track reached, if any.
    placeId ??= stats.reached[0] ?? null;
    track = {
      gpxUrl,
      distanceKm: stats.distanceKm,
      elevationGain: stats.elevationGain,
      durationMin: stats.durationMin,
      startedAt: stats.startedAt,
      summitReached: placeId !== null && stats.reached.includes(placeId),
      line: stats.line,
    };
  }

  // Tie the post to the user's booking for this tour, so it can count as verified once confirmed.
  // Only departures that have already happened: a post can't be about a trip still to come.
  const booking = listing
    ? await db.booking.findFirst({
        where: {
          userId,
          status: { not: "cancelled" },
          items: { some: { inventory: { listingId: listing.id, date: { lte: todayVN() } } } },
        },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      })
    : null;

  const post = await db.post.create({
    data: {
      text,
      visibility,
      userId,
      listingId: listing?.id ?? null,
      placeId,
      bookingId: booking?.id ?? null,
      photos: { create: photos },
      ...(track ? { track: { create: track } } : {}),
    },
    select: { id: true },
  });
  return getPost(userId, post.id);
}

export async function deletePost(userId: string, postId: string) {
  const post = await db.post.findUnique({
    where: { id: postId },
    select: { userId: true, photos: { select: { url: true } }, track: { select: { gpxUrl: true } } },
  });
  if (!post || post.userId !== userId) throw notFound("Không tìm thấy bài này.");
  await db.post.delete({ where: { id: postId } });
  await deleteUploads([...post.photos.map((p) => p.url), ...(post.track?.gpxUrl ? [post.track.gpxUrl] : [])]);
}

export async function setLike(userId: string, postId: string, liked: boolean) {
  const post = await db.post.findFirst({ where: { id: postId, ...visibleTo(userId) }, select: { id: true } });
  if (!post) throw notFound("Không tìm thấy bài này.");
  if (liked) await db.like.createMany({ data: [{ userId, postId }], skipDuplicates: true });
  else await db.like.deleteMany({ where: { userId, postId } });
  return { liked, likes: await db.like.count({ where: { postId } }) };
}
