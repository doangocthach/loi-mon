import type { Metadata } from "next";
import Link from "next/link";
import { MousePointerClick, Plus } from "lucide-react";
import { ProgramCard } from "@/components/program/ProgramCard";
import { getCurrentUser } from "@/lib/current-user";
import { listPrograms } from "@/lib/services/programs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Giáo án",
  description: "Giáo án chạy bộ, trail và trekking do người tập thật soạn, xem được từng buổi, từng tuần.",
};

export default async function ProgramsPage() {
  const me = await getCurrentUser();
  const [mine, all] = await Promise.all([listPrograms(me.id, { mine: true }), listPrograms(me.id)]);
  const others = all.filter((p) => p.creator.id !== me.id);

  return (
    <div className="pt-5">
      <section className="bg-grad-night relative overflow-hidden rounded-[28px] px-6 py-10 text-white shadow-lift sm:px-10 sm:py-14">
        <div className="bg-grad-brand absolute -top-24 -right-16 h-72 w-72 rounded-full opacity-30 blur-3xl" aria-hidden="true" />
        <div className="bg-grad-sun absolute -right-10 -bottom-32 h-64 w-64 rounded-full opacity-25 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <span className="chip glass-dark">
            <MousePointerClick className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
            Soạn bằng kéo thả, không cần file Excel
          </span>
          <h1 className="mt-4 max-w-[18ch] text-[clamp(2.2rem,5.5vw,3.8rem)]">
            <span className="text-grad-glow">Giáo án</span> nhìn là hiểu, tập là theo được
          </h1>
          <p className="mt-3 max-w-[50ch] text-white/75 sm:text-lg">
            Từng buổi là một khối có hình dáng cường độ, từng tuần thấy rõ tăng hay giảm tải. Soạn một lần, gửi link cho học viên.
          </p>
          <Link href="/giao-an/tao" className="btn btn-primary mt-7">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo giáo án
          </Link>
        </div>
      </section>

      {mine.length > 0 && (
        <section className="pt-12">
          <p className="eyebrow">{mine.length} giáo án</p>
          <h2 className="mt-2 text-[clamp(1.6rem,3vw,2.2rem)]">Giáo án của tôi</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((p) => (
              <ProgramCard key={p.id} program={p} href={`/giao-an/${p.id}/sua`} />
            ))}
          </div>
        </section>
      )}

      <section className="pt-12">
        <p className="eyebrow">Từ cộng đồng</p>
        <h2 className="mt-2 text-[clamp(1.6rem,3vw,2.2rem)]">Giáo án mới</h2>
        {others.length === 0 ? (
          <p className="card mt-6 p-8 text-muted">Chưa có giáo án nào được xuất bản.</p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <ProgramCard key={p.id} program={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
