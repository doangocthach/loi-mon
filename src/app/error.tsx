"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="py-16">
      <h1 className="text-[clamp(2rem,5vw,3rem)]">Không tải được dữ liệu</h1>
      <p className="mt-3 text-muted">Máy chủ hoặc cơ sở dữ liệu đang không phản hồi. Thử tải lại sau ít phút.</p>
      <button onClick={reset} className="mt-5 rounded-full bg-green px-6 py-3 font-semibold text-green-ink">
        Tải lại
      </button>
    </div>
  );
}
