import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import type { UserCard } from "@/lib/services/users";

/** "Gợi ý theo dõi": people with public posts the viewer doesn't follow yet. */
export function UserSuggestions({ users, title = "Gợi ý theo dõi" }: { users: UserCard[]; title?: string }) {
  if (users.length === 0) return null;
  return (
    <section className="card p-5" aria-label={title}>
      <h2 className="text-base">{title}</h2>
      <ul className="mt-4 space-y-4">
        {users.map((u) => (
          <li key={u.id} className="flex items-center gap-3">
            <Link href={`/u/${u.id}`} aria-label={`Trang của ${u.name}`}>
              <Avatar name={u.name} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/u/${u.id}`} className="block truncate font-bold hover:text-green-deep">
                {u.name}
              </Link>
              <p className="truncate text-xs text-muted">{u.bio ?? `${u.posts} bài chia sẻ`}</p>
            </div>
            <FollowButton userId={u.id} following={u.following} />
          </li>
        ))}
      </ul>
    </section>
  );
}
