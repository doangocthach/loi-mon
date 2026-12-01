import { db } from "@/lib/db";
import { badInput, notFound } from "@/lib/errors";

export type UserCard = { id: string; name: string; bio: string | null; followers: number; posts: number; following: boolean };

export type PublicProfile = {
  id: string;
  name: string;
  bio: string | null;
  createdAt: Date;
  isMe: boolean;
  /** The viewer follows this user. */
  following: boolean;
  counts: { posts: number; followers: number; following: number };
};

export async function getPublicProfile(viewerId: string, userId: string): Promise<PublicProfile> {
  const u = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      bio: true,
      createdAt: true,
      followers: { where: { followerId: viewerId }, select: { followerId: true } },
      _count: {
        select: {
          followers: true,
          following: true,
          // Others only see public posts in the count; you see all of yours.
          posts: { where: userId === viewerId ? {} : { visibility: "public" } },
        },
      },
    },
  });
  if (!u) throw notFound("Không tìm thấy người dùng này.");
  return {
    id: u.id,
    name: u.name,
    bio: u.bio,
    createdAt: u.createdAt,
    isMe: u.id === viewerId,
    following: u.followers.length > 0,
    counts: { posts: u._count.posts, followers: u._count.followers, following: u._count.following },
  };
}

/** Follow or unfollow; both are idempotent. Returns the new state and follower count. */
export async function setFollow(viewerId: string, userId: string, follow: boolean) {
  if (viewerId === userId) throw badInput("Không thể tự theo dõi chính mình.");
  const target = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!target) throw notFound("Không tìm thấy người dùng này.");
  if (follow) {
    await db.follow.createMany({ data: [{ followerId: viewerId, followedId: userId }], skipDuplicates: true });
  } else {
    await db.follow.deleteMany({ where: { followerId: viewerId, followedId: userId } });
  }
  return { following: follow, followers: await db.follow.count({ where: { followedId: userId } }) };
}

/** People to follow: active posters the viewer doesn't follow yet. */
export async function suggestUsers(viewerId: string, limit = 4): Promise<UserCard[]> {
  const rows = await db.user.findMany({
    where: { id: { not: viewerId }, followers: { none: { followerId: viewerId } }, posts: { some: { visibility: "public" } } },
    select: {
      id: true,
      name: true,
      bio: true,
      _count: { select: { followers: true, posts: { where: { visibility: "public" } } } },
    },
    orderBy: [{ posts: { _count: "desc" } }, { name: "asc" }],
    take: limit,
  });
  return rows.map((u) => ({ id: u.id, name: u.name, bio: u.bio, followers: u._count.followers, posts: u._count.posts, following: false }));
}
