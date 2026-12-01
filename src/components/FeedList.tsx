"use client";

import { useEffect, useState } from "react";
import { PostCard } from "@/components/PostCard";
import { callApi } from "@/lib/client";
import type { PostView } from "@/lib/services/posts";

/** The first page comes from the server; older pages load here, through the same API. */
type Props = {
  initial: PostView[];
  nextCursor: string | null;
  empty: React.ReactNode;
  /** Extra filters for GET /api/posts, e.g. { author: userId }. */
  filter?: Record<string, string>;
};

export function FeedList({ initial, nextCursor, empty, filter }: Props) {
  const [posts, setPosts] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A server refresh (new post, deletion) hands us a fresh first page: start over from it.
  useEffect(() => {
    setPosts(initial);
    setCursor(nextCursor);
  }, [initial, nextCursor]);

  async function loadMore() {
    if (!cursor) return;
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({ ...filter, cursor });
      const page = await callApi<{ posts: PostView[]; nextCursor: string | null }>(`/api/posts?${q}`);
      setPosts((p) => [...p, ...page.posts.filter((n) => !p.some((o) => o.id === n.id))]);
      setCursor(page.nextCursor);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }

  if (posts.length === 0) return <>{empty}</>;

  return (
    <div>
      <div className="space-y-8">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-6 text-sm text-orange-deep">
          {error}
        </p>
      )}
      {cursor && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="mt-8 w-full rounded-full border border-line px-6 py-3 font-semibold hover:bg-surface disabled:opacity-60"
        >
          {loading ? "Đang tải…" : "Xem bài cũ hơn"}
        </button>
      )}
    </div>
  );
}
