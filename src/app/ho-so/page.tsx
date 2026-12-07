import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";
import { getCurrentUser } from "@/lib/current-user";
import { getProfile } from "@/lib/services/achievements";
import { listPosts } from "@/lib/services/posts";
import { listPrograms } from "@/lib/services/programs";
import { getPublicProfile } from "@/lib/services/users";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hồ sơ" };

export default async function MyProfilePage() {
  const me = await getCurrentUser();
  const [profile, { stats, achievements }, posts, programs] = await Promise.all([
    getPublicProfile(me.id, me.id),
    getProfile(me.id),
    listPosts({ viewerId: me.id, authorId: me.id }),
    listPrograms(me.id, { mine: true }),
  ]);
  return (
    <ProfileView profile={profile} stats={stats} achievements={achievements} totalAchievements={achievements.length} posts={posts} programs={programs} />
  );
}
