export const vnd = (n: number) => `${Math.round(n).toLocaleString("vi-VN")} đ`;
export const num = (n: number) => n.toLocaleString("vi-VN");
export const km = (n: number) => `${n.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;

/** Inventory dates are stored as DATE (UTC midnight), so format in UTC to avoid day shifts. */
export const formatDate = (d: Date) =>
  d.toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

export const duration = (days: number) => (days > 1 ? `${days} ngày ${days - 1} đêm` : "Trong ngày");

export const durationMin = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} giờ${m ? ` ${m} phút` : ""}` : `${m} phút`;
};

export function relativeDay(d: Date, now = new Date()) {
  const days = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
  if (days < 1) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  if (days < 7) return `${days} ngày trước`;
  if (days < 30) return `${Math.floor(days / 7)} tuần trước`;
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Today at UTC midnight in Vietnam time, for comparing against DATE columns. */
export function todayVN() {
  const s = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  return new Date(`${s}T00:00:00.000Z`);
}

/** Up to two initials from the last words of a Vietnamese name, e.g. "Minh Anh" → "MA". */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/** Compact form for lists, e.g. "Th 6, 04/12". */
export const formatShortDate = (d: Date) =>
  d.toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });
