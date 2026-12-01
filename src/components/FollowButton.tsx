"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { callApi } from "@/lib/client";

/** Follow / unfollow toggle. `refresh` re-renders the page afterwards (for follower counts). */
export function FollowButton({
  userId,
  following: initial,
  size = "sm",
  refresh = false,
}: {
  userId: string;
  following: boolean;
  size?: "sm" | "md";
  refresh?: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const next = !following;
    setBusy(true);
    setFollowing(next);
    try {
      const res = await callApi<{ following: boolean }>(`/api/users/${userId}/follow`, { method: next ? "PUT" : "DELETE" });
      setFollowing(res.following);
      if (refresh) router.refresh();
    } catch {
      setFollowing(!next);
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      className={`btn ${size === "sm" ? "btn-sm" : ""} ${following ? "btn-secondary" : "btn-primary"}`}
    >
      {following ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
      {following ? "Đang theo dõi" : "Theo dõi"}
    </button>
  );
}
