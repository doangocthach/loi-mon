"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { callApi } from "@/lib/client";

/** Optimistic like toggle; reverts if the request fails. */
export function LikeButton({ postId, liked: initialLiked, likes: initialLikes }: { postId: string; liked: boolean; likes: number }) {
  const [liked, setLiked] = useState(initialLiked);
  const [likes, setLikes] = useState(initialLikes);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !liked;
    setBusy(true);
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    try {
      const res = await callApi<{ liked: boolean; likes: number }>(`/api/posts/${postId}/like`, { method: next ? "PUT" : "DELETE" });
      setLiked(res.liked);
      setLikes(res.likes);
    } catch {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? "Bỏ thích" : "Thích"}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold transition active:scale-95 ${
        liked ? "bg-grad-sun text-orange-ink shadow-sun" : "bg-surface text-ink hover:bg-orange-soft"
      }`}
    >
      <Heart className={`h-4 w-4 ${liked ? "fill-orange-ink text-orange-ink" : "text-orange"}`} aria-hidden="true" />
      {likes > 0 ? likes : "Thích"}
    </button>
  );
}
