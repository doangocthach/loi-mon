export type Difficulty = 1 | 2 | 3;

/** Shape of Listing.attributes when Listing.type === "tour". */
export type TourAttributes = {
  days: number;
  distanceKm: number;
  difficulty: Difficulty;
  startAltitude: number;
  departFrom: string;
  itinerary: string[];
  included: string[];
  /** Altitudes in metres, evenly spaced along the route, start to finish. */
  elevationProfile: number[];
};

/** Shape of Achievement.rule. Evaluated by the achievement engine (milestone 5). */
export type AchievementRule =
  | { kind: "peak"; place: string } // Place.slug
  | { kind: "collection"; places: string[] } // all of these Place slugs
  | { kind: "cumulative"; metric: "elevationGain" | "distanceKm"; target: number }
  | { kind: "season"; place: string | null; months: number[] } // null = any peak
  | { kind: "milestone"; event: "first_summit" | "first_verified" | "posts"; count?: number };

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: "Dễ", 2: "Vừa", 3: "Khó" };

/** Mirrors the BookingStatus enum in prisma/schema.prisma, without importing the Prisma runtime. */
export const BOOKING_STATUSES = ["pending_deposit", "confirmed", "cancelled"] as const;
export type BookingStatusValue = (typeof BOOKING_STATUSES)[number];
export const BOOKING_STATUS_LABEL: Record<BookingStatusValue, string> = {
  pending_deposit: "Chờ cọc",
  confirmed: "Đã xác nhận",
  cancelled: "Đã hủy",
};

function isNumberArray(v: unknown): v is number[] {
  return Array.isArray(v) && v.every((n) => typeof n === "number");
}
function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((s) => typeof s === "string");
}

/** Validates JSON coming from the database so pages never render half-shaped data. */
export function parseTourAttributes(raw: unknown): TourAttributes {
  const a = raw as Partial<TourAttributes> | null;
  if (
    !a ||
    typeof a.days !== "number" ||
    typeof a.distanceKm !== "number" ||
    ![1, 2, 3].includes(a.difficulty as number) ||
    typeof a.startAltitude !== "number" ||
    typeof a.departFrom !== "string" ||
    !isStringArray(a.itinerary) ||
    !isStringArray(a.included) ||
    !isNumberArray(a.elevationProfile) ||
    a.elevationProfile.length < 2
  ) {
    throw new Error("Invalid tour attributes");
  }
  return a as TourAttributes;
}
