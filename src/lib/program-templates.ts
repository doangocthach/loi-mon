// Ready-made programs: starting points in the builder and sample data in the seed.
import { emptyWeek, newSession, uid, type ProgramDraft, type Session, type SessionType, type Week } from "@/lib/programs";

function s(type: SessionType, patch: Partial<Session> = {}): Session {
  return { ...newSession(type), ...patch };
}

function week(focus: string, plan: Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, Session[]>>): Week {
  const w = emptyWeek(focus);
  for (const [day, sessions] of Object.entries(plan)) w.days[Number(day)] = sessions ?? [];
  return w;
}

const steady = (minutes: number, zone: 1 | 2 | 3 | 4 | 5 = 2, label?: string) => ({ id: uid(), kind: "steady" as const, minutes, zone, ...(label ? { label } : {}) });

/** Six weeks to get a beginner ready for a first two-day trek above 2,800 m. */
export function summitReadyTemplate(): ProgramDraft {
  const easy = (m: number) => s("easy", { title: `Chạy nhẹ ${m}'`, steps: [steady(m)] });
  const stairs = (reps: number) =>
    s("hill", {
      title: `Cầu thang ${reps} lượt`,
      steps: [
        { id: uid(), kind: "warmup", minutes: 10, zone: 2 },
        { id: uid(), kind: "interval", minutes: 3, zone: 4, reps, restMinutes: 2, restZone: 2, label: "Leo cầu thang" },
        { id: uid(), kind: "cooldown", minutes: 8, zone: 1 },
      ],
    });
  const hike = (m: number, kg: number) => s("hike", { title: `Đi bộ đeo balo ${kg} kg`, steps: [steady(m, 2, `Balo ${kg} kg`)] });
  const legs = s("strength", { title: "Chân và core", minutes: 35, notes: "Squat 3×12, lunge 3×10 mỗi chân, bước bục 3×15, plank 3×40 giây." });
  const stretch = s("mobility", { title: "Giãn cơ, lăn cơ", minutes: 20 });

  return {
    title: "Sẵn sàng lên đỉnh: 6 tuần cho chuyến trekking đầu tiên",
    summary:
      "Dành cho người chưa leo núi bao giờ, muốn đi một đỉnh 2 ngày như Lảo Thẩn hay Nhìu Cồ San. Ba buổi một tuần, tăng dần sức chân và sức bền, tuần cuối giảm tải để lên đường thật khỏe.",
    sport: "trekking",
    level: 1,
    priceVnd: 199_000,
    theme: "night",
    structure: {
      weeks: [
        week("Làm quen", { 1: [easy(25)], 3: [legs], 5: [hike(60, 4)], 6: [stretch] }),
        week("Xây nền", { 1: [easy(30)], 3: [stairs(4)], 5: [hike(90, 5)], 6: [stretch] }),
        week("Xây nền", { 1: [easy(35)], 2: [legs], 3: [stairs(5)], 5: [hike(120, 6)] }),
        week("Tăng tải", { 1: [easy(40)], 2: [legs], 3: [stairs(6)], 5: [hike(150, 7)], 6: [easy(30)] }),
        week("Đỉnh tải", { 1: [easy(40)], 2: [legs], 3: [stairs(8)], 5: [hike(180, 8)], 6: [hike(120, 8)] }),
        week("Giảm tải, lên đường", { 1: [easy(30)], 3: [stairs(3)], 4: [s("rest", { title: "Nghỉ, soạn đồ" })], 5: [hike(240, 7)], 6: [hike(300, 7)] }),
      ],
    },
  };
}

/** Starting point for "Bắt đầu trống". */
export function blankDraft(): ProgramDraft {
  return { title: "", summary: "", sport: "running", level: 1, priceVnd: 0, theme: "brand", structure: { weeks: [emptyWeek("Tuần 1")] } };
}

/** Four weeks from running 5K to a first 10K, three runs a week. */
export function firstTenKTemplate(): ProgramDraft {
  const easy = (m: number, km?: number) => s("easy", { title: `Chạy nhẹ ${m}'`, distanceKm: km, steps: [steady(m)] });
  const long = (m: number, km: number) => s("long", { title: `Chạy dài ${km} km`, distanceKm: km, steps: [{ id: uid(), kind: "warmup", minutes: 5, zone: 1 }, steady(m - 5, 2)] });
  const intervals = (reps: number) =>
    s("interval", {
      title: `Biến tốc ${reps} × 400 m`,
      steps: [
        { id: uid(), kind: "warmup", minutes: 12, zone: 2 },
        { id: uid(), kind: "interval", minutes: 2, zone: 4, reps, restMinutes: 1.5, restZone: 1, label: "400 m nhanh" },
        { id: uid(), kind: "cooldown", minutes: 8, zone: 1 },
      ],
    });
  return {
    title: "10K đầu tiên trong 4 tuần",
    summary: "Đã chạy được 5K liên tục? Bốn tuần, ba buổi một tuần: một buổi nhẹ, một buổi biến tốc, một buổi chạy dài cuối tuần.",
    sport: "running",
    level: 1,
    priceVnd: 0,
    theme: "brand",
    structure: {
      weeks: [
        week("Làm quen", { 1: [easy(30, 4)], 3: [intervals(4)], 6: [long(45, 6)] }),
        week("Tăng quãng", { 1: [easy(35, 5)], 3: [intervals(6)], 6: [long(55, 7.5)] }),
        week("Đỉnh tải", { 1: [easy(40, 6)], 3: [intervals(8)], 5: [s("mobility", { title: "Giãn cơ" })], 6: [long(65, 9)] }),
        week("Ngày chạy 10K", { 1: [easy(30, 4)], 3: [intervals(4)], 4: [s("rest")], 6: [long(70, 10)] }),
      ],
    },
  };
}
