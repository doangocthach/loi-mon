"use client";

import { useEffect, useState } from "react";
import { vnd } from "@/lib/format";

/**
 * Phones and tablets: the booking form sits below a long page, so a bar above the tab bar
 * jumps to it. Hidden once the form itself is on screen, and on wide screens where the
 * form is a sticky sidebar.
 */
export function StickyBookingBar({ price, targetId, soldOut }: { price: number; targetId: string; soldOut: boolean }) {
  const [formVisible, setFormVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(target);
    return () => io.disconnect();
  }, [targetId]);

  return (
    <div
      aria-hidden={formVisible}
      className={`fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-bg/95 backdrop-blur-xl transition-transform md:bottom-0 lg:hidden ${
        formVisible ? "pointer-events-none translate-y-full opacity-0" : ""
      }`}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-3">
        <p className="leading-tight">
          <span className="block text-xs text-muted">Từ</span>
          <b className="text-lg font-extrabold">{vnd(price)}</b>
          <span className="text-sm text-muted"> / người</span>
        </p>
        <a
          href={`#${targetId}`}
          tabIndex={formVisible ? -1 : undefined}
          className="btn btn-primary"
        >
          {soldOut ? "Xem lịch" : "Chọn ngày"}
        </a>
      </div>
    </div>
  );
}
