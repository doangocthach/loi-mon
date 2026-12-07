import { NextResponse } from "next/server";
import { api, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { createPost, listPosts } from "@/lib/services/posts";

// GET /api/posts?cursor=&tour=<slug>&author=<userId>&feed=following|programs&limit=10
// Public posts plus your own private ones, newest first. feed=following: only people you follow;
// feed=programs: only posts with a published training program attached.
export const GET = api(async (req) => {
  const user = await getCurrentUser();
  const q = new URL(req.url).searchParams;
  const tour = q.get("tour");
  const listing = tour ? await db.listing.findUnique({ where: { slug: tour }, select: { id: true } }) : null;
  if (tour && !listing) return NextResponse.json({ posts: [], nextCursor: null });
  const page = await listPosts({
    viewerId: user.id,
    cursor: q.get("cursor"),
    limit: Number(q.get("limit")) || undefined,
    listingId: listing?.id,
    authorId: q.get("author") ?? undefined,
    followingOnly: q.get("feed") === "following",
    withProgram: q.get("feed") === "programs",
  });
  return NextResponse.json(page);
});

// POST /api/posts { text, photos: [{ url, alt }], gpxUrl, tour, program, visibility }
// program: id of one of your published programs.
// Upload files first through POST /api/uploads; this only accepts URLs it issued.
// Answers { post, achievements } where achievements lists the ones this post just earned.
export const POST = api(async (req) => {
  const user = await getCurrentUser();
  const { post, achievements } = await createPost(user.id, await readJson(req));
  return NextResponse.json({ post, achievements }, { status: 201 });
});
