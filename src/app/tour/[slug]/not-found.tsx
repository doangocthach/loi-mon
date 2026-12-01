import Link from "next/link";

export default function TourNotFound() {
  return (
    <div className="py-16">
      <h1 className="text-[clamp(2rem,5vw,3rem)]">Không có tour này</h1>
      <p className="mt-3 text-muted">Tour có thể đã ngừng bán hoặc đường dẫn bị sai.</p>
      <Link href="/#tours" className="mt-5 inline-block rounded-full bg-green px-6 py-3 font-semibold text-green-ink">
        Xem tất cả tour
      </Link>
    </div>
  );
}
