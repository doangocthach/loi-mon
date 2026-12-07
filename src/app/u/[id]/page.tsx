import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProfileView } from "@/components/ProfileView";
import { getCurrentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/services/achievements";
import { listPosts } from "@/lib/services/posts";
import { listPrograms } from "@/lib/services/programs";
import { getPublicProfile } from "@/lib/services/users";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const u = await db.user.findUnique({ where: { id: (await params).id }, select: { name: true, bio: true } });
  return u ? { title: u.name, description: u.bio ?? undefined } : { title: "Không tìm thấy người dùng" };
}

export default async function UserPage({ params }: { params: Params }) {
  const { id } = await params;
  const me = await getCurrentUser();
  // Before any data loading, so the response is a real redirect / 404 (no loading.tsx above this page).
  if (id === me.id) redirect("/ho-so");
  if (!(await db.user.findUnique({ where: { id }, select: { id: true } }))) notFound();

  const [profile, { stats, achievements }, posts, programs] = await Promise.all([
    getPublicProfile(me.id, id),
    getProfile(id),
    listPosts({ viewerId: me.id, authorId: id }),
    listPrograms(me.id, { creatorId: id }),
  ]);
  return (
    <ProfileView
      profile={profile}
      stats={stats}
      achievements={achievements.filter((a) => a.earnedAt)}
      totalAchievements={achievements.length}
      posts={posts}
      programs={programs}
    />
  );
}
