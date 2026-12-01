import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lối Mòn – đặt tour trekking", template: "%s – Lối Mòn" },
  description: "Tour trekking Tây Bắc từ các đơn vị có giấy phép lữ hành, kèm nhật ký của người đã đi.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

// Pages added in later milestones register here.
const NAV = [
  { href: "/#tours", label: "Tour" },
  { href: "/nhat-ky", label: "Nhật ký" },
  { href: "/chuyen-cua-toi", label: "Chuyến của tôi" },
  { href: "/ho-so", label: "Hồ sơ" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" />
      </head>
      <body className="min-h-dvh">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5">
            <Logo />
            <nav aria-label="Điều hướng chính" className="flex gap-1">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-full px-3.5 py-2 text-sm font-medium hover:bg-surface">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-[1200px] px-5">{children}</main>
        <footer className="mt-20 border-t border-line">
          <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-3 px-5 py-6 text-sm text-muted">
            <span>Lối Mòn</span>
            <span>Bản thử nghiệm: đơn vị tổ chức, giá và nhật ký là dữ liệu mẫu.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
