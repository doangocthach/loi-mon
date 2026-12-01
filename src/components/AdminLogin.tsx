"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi } from "@/lib/client";

export function AdminLogin() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await callApi("/api/admin/session", { body: { key } });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 max-w-sm">
      <label className="block text-sm font-medium">
        Mật khẩu quản trị
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-2xl border border-line px-4 py-3"
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-orange-deep">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="mt-4 rounded-full bg-green px-6 py-3 font-semibold text-green-ink disabled:opacity-60">
        {busy ? "Đang kiểm tra…" : "Vào trang quản trị"}
      </button>
    </form>
  );
}
