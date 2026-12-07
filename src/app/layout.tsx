import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { Logo } from "@/components/Logo";
import { BottomNav, TopNav } from "@/components/SiteNav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lối Mòn – đặt tour trekking", template: "%s – Lối Mòn" },
  description: "Tour trekking Tây Bắc từ các đơn vị có giấy phép lữ hành, kèm chia sẻ thật từ người đã đi.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Browser extensions add classes/attributes to <html> and <body> before React loads
    // (e.g. "mdl-js"). This ignores mismatches on these two elements' own attributes only;
    // their children are still checked.
    <html lang="vi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" />
      </head>
      {/* Bottom padding on phones keeps the last content clear of the tab bar. */}
      <body className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0" suppressHydrationWarning>
        <header className="glass sticky top-0 z-20 border-x-0 border-t-0 border-b-line/70">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5">
            <Logo />
            <div className="ml-auto flex items-center gap-4">
              <TopNav />
              <Link href="/kham-pha#chia-se" className="btn btn-primary btn-sm hidden lg:inline-flex">
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Chia sẻ chuyến đi
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1200px] px-5">{children}</main>
        <footer className="bg-grad-night relative mt-24 overflow-hidden text-white">
          <div className="bg-grad-brand pointer-events-none absolute -top-32 -left-24 h-72 w-72 rounded-full opacity-25 blur-3xl" aria-hidden="true" />
          <div className="bg-grad-sun pointer-events-none absolute -right-24 -bottom-32 h-72 w-72 rounded-full opacity-20 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-[1200px] gap-8 px-5 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <Logo onDark />
              <p className="mt-3 max-w-[38ch] text-sm text-white/70">
                Tour trekking Tây Bắc từ các đơn vị có giấy phép lữ hành, và chia sẻ thật từ người vừa xuống núi.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold">Đi đâu</p>
              <ul className="mt-3 space-y-2 text-sm text-white/70">
                <li><Link href="/#tours" className="hover:text-white">Tour sắp khởi hành</Link></li>
                <li><Link href="/kham-pha" className="hover:text-white">Khám phá</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold">Của bạn</p>
              <ul className="mt-3 space-y-2 text-sm text-white/70">
                <li><Link href="/chuyen-cua-toi" className="hover:text-white">Chuyến của tôi</Link></li>
                <li><Link href="/ho-so" className="hover:text-white">Hồ sơ và thành tựu</Link></li>
              </ul>
            </div>
          </div>
          <div className="relative border-t border-white/10">
            <p className="mx-auto max-w-[1200px] px-5 py-5 text-xs text-white/55">
              Bản thử nghiệm: đơn vị tổ chức, giá và bài chia sẻ là dữ liệu mẫu.
            </p>
          </div>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
