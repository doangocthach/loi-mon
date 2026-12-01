import { NextResponse } from "next/server";
import { api, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { createPost, listPosts } from "@/lib/services/posts";

// GET /api/posts?cursor=&tour=<slug>&limit=10: public posts (plus your private ones), newest first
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
  });
  return NextResponse.json(page);
});

// POST /api/posts { text, photos: [{ url, alt }], gpxUrl, tour, visibility }
// Upload files first through POST /api/uploads; this only accepts URLs it issued.
export const POST = api(async (req) => {
  const user = await getCurrentUser();
  const post = await createPost(user.id, await readJson(req));
  return NextResponse.json({ post }, { status: 201 });
});
