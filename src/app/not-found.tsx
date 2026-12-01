import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16">
      <h1 className="text-[clamp(2rem,5vw,3rem)]">Không có trang này</h1>
      <p className="mt-3 text-muted">Đường dẫn có thể bị sai hoặc trang đã được chuyển đi.</p>
      <Link href="/" className="mt-5 inline-block rounded-full bg-green px-6 py-3 font-semibold text-green-ink">
        Về trang chủ
      </Link>
    </div>
  );
}
