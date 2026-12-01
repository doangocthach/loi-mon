"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi } from "@/lib/client";

type Props = {
  endpoint: string;
  method?: "POST" | "DELETE" | "PUT";
  label: string;
  /** Asked inline before the request is sent. Omit to act on the first click. */
  question?: string;
  confirmLabel?: string;
  tone?: "primary" | "danger" | "quiet";
  /** Where to go afterwards; defaults to refreshing the current page. */
  then?: string;
};

const TONE = {
  primary: "bg-green text-green-ink hover:brightness-95",
  danger: "border border-line text-ink hover:border-orange hover:text-orange-deep",
  quiet: "text-muted hover:text-ink",
};

/** A button that calls one API endpoint, with an inline "are you sure" step instead of a browser dialog. */
export function ActionButton({ endpoint, method = "POST", label, question, confirmLabel, tone = "danger", then }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "asking" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setState("busy");
    setError(null);
    try {
      await callApi(endpoint, { method, body: method === "DELETE" ? undefined : {} });
      if (then) router.push(then);
      else router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setState("idle");
  }

  const base = "rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60";
  return (
    <div className="flex flex-col items-start gap-2">
      {state === "asking" ? (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={question}>
          <span className="text-sm">{question}</span>
          <button type="button" onClick={run} className={`${base} ${tone === "primary" ? TONE.primary : "bg-orange text-orange-ink"}`}>
            {confirmLabel ?? label}
          </button>
          <button type="button" onClick={() => setState("idle")} className={`${base} ${TONE.quiet}`}>
            Thôi
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={state === "busy"}
          onClick={() => (question ? setState("asking") : run())}
          className={`${base} ${TONE[tone]}`}
        >
          {state === "busy" ? "Đang xử lý…" : label}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-orange-deep">
          {error}
        </p>
      )}
    </div>
  );
}
