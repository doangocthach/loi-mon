import { isVerifiedPost } from "@/lib/achievement-rules";
import { db } from "@/lib/db";
import { badInput, notFound } from "@/lib/errors";
import { todayVN } from "@/lib/format";
import { syncAchievements, type EarnedAchievement } from "@/lib/services/achievements";
import { toPhoto, type Photo } from "@/lib/services/listings";
import { deleteUploads, readUploadText, verifyUpload } from "@/lib/storage";
import { parseGpx, trackStats, type LineString } from "@/lib/tracks";
import { MAX_PHOTOS_PER_POST, MAX_POST_TEXT } from "@/lib/uploads";
import { parseStructure, programStats, SPORTS, THEMES, type Sport, type Theme } from "@/lib/programs";
import { oneOf, optionalId } from "@/lib/validate";
import type { Prisma } from "@/generated/prisma/client";

export type AttachedProgram = {
  id: string;
  title: string;
  sport: Sport;
  level: 1 | 2 | 3;
  priceVnd: number;
  theme: Theme;
  published: boolean;
  weeks: number;
  perWeek: number;
  loads: number[];
};

export type PostView = {
  id: string;
  text: string;
  /** ISO string, so the same shape works in server pages, client components and the JSON API. */
  createdAt: string;
  visibility: "public" | "private";
  /** `following`: the viewer follows the author. */
  author: { id: string; name: string; following: boolean };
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
  /** Training program the author attached; hidden from others once it is unpublished. */
  program: AttachedProgram | null;
  place: { name: string; altitude: number } | null;
  /** Linked to a confirmed booking for a tour at the same place. */
  verified: boolean;
  likes: number;
  liked: boolean;
};

const include = (viewerId: string) =>
  ({
    user: { select: { id: true, name: true, followers: { where: { followerId: viewerId }, select: { followerId: true } } } },
    photos: { orderBy: { order: "asc" } },
    track: true,
    listing: { select: { slug: true, title: true } },
    program: {
      select: { id: true, title: true, sport: true, level: true, priceVnd: true, theme: true, published: true, creatorId: true, structure: true },
    },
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

function attached(pr: PostRow["program"], viewerId: string): AttachedProgram | null {
  if (!pr || !(pr.published || pr.creatorId === viewerId)) return null;
  let stats = { weeks: 0, perWeek: 0, loads: [] as number[] };
  try {
    stats = programStats(parseStructure(pr.structure));
  } catch {
    /* keep zeros: a broken structure shouldn't break the feed */
  }
  return {
    id: pr.id,
    title: pr.title,
    sport: SPORTS.includes(pr.sport as Sport) ? (pr.sport as Sport) : "other",
    level: (pr.level === 2 || pr.level === 3 ? pr.level : 1) as 1 | 2 | 3,
    priceVnd: pr.priceVnd,
    theme: THEMES.includes(pr.theme as Theme) ? (pr.theme as Theme) : "brand",
    published: pr.published,
    weeks: stats.weeks,
    perWeek: stats.perWeek,
    loads: stats.loads,
  };
}

function toView(p: PostRow, viewerId: string): PostView {
  return {
    id: p.id,
    text: p.text,
    createdAt: p.createdAt.toISOString(),
    visibility: p.visibility,
    author: { id: p.user.id, name: p.user.name, following: p.user.followers.length > 0 },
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
    program: attached(p.program, viewerId),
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
  /** Only posts by people the viewer follows ("Đang theo dõi"). */
  followingOnly?: boolean;
  /** Only posts that have at least one photo (for photo teasers). */
  withPhotos?: boolean;
  /** Only posts with a published program attached ("Giáo án" tab). */
  withProgram?: boolean;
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
        ...(opts.followingOnly ? [{ user: { followers: { some: { followerId: opts.viewerId } } } }] : []),
        ...(opts.withPhotos ? [{ photos: { some: {} } }] : []),
        ...(opts.withProgram ? [{ program: { is: { published: true } } }] : []),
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

/** Saves the post, then re-evaluates achievements; `achievements` lists the ones it just earned. */
export async function createPost(
  userId: string,
  input: Record<string, unknown>,
): Promise<{ post: PostView; achievements: EarnedAchievement[] }> {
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
  // Trainers attach their own published programs; a draft would show nothing to readers.
  const programId = optionalId(input.program, "giáo án");
  const program = programId
    ? await db.program.findFirst({ where: { id: programId, creatorId: userId, published: true }, select: { id: true } })
    : null;
  if (programId && !program) throw badInput("Chỉ gắn được giáo án đã xuất bản của bạn.");
  if (!text && photos.length === 0 && !gpxUrl && !program) throw badInput("Viết vài dòng, thêm ảnh, file GPX hoặc gắn giáo án.");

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
      programId: program?.id ?? null,
      photos: { create: photos },
      ...(track ? { track: { create: track } } : {}),
    },
    select: { id: true },
  });
  const achievements = await syncAchievements(userId);
  return { post: await getPost(userId, post.id), achievements };
}

export async function deletePost(userId: string, postId: string) {
  const post = await db.post.findUnique({
    where: { id: postId },
    select: { userId: true, photos: { select: { url: true } }, track: { select: { gpxUrl: true } } },
  });
  if (!post || post.userId !== userId) throw notFound("Không tìm thấy bài này.");
  await db.post.delete({ where: { id: postId } });
  await syncAchievements(userId);
  await deleteUploads([...post.photos.map((p) => p.url), ...(post.track?.gpxUrl ? [post.track.gpxUrl] : [])]);
}

export async function setLike(userId: string, postId: string, liked: boolean) {
  const post = await db.post.findFirst({ where: { id: postId, ...visibleTo(userId) }, select: { id: true } });
  if (!post) throw notFound("Không tìm thấy bài này.");
  if (liked) await db.like.createMany({ data: [{ userId, postId }], skipDuplicates: true });
  else await db.like.deleteMany({ where: { userId, postId } });
  return { liked, likes: await db.like.count({ where: { postId } }) };
}
