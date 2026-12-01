// Booking and verification rules against a real Postgres (TEST_DATABASE_URL, wiped per test).
// Skipped when TEST_DATABASE_URL is unset. Modules that open a database connection are
// imported inside beforeAll, after test/setup.ts has pointed them at the test database.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "./test-db";

type Db = typeof import("@/lib/db").db;
type Bookings = typeof import("@/lib/services/bookings");
type Achievements = typeof import("@/lib/services/achievements");

describe.skipIf(!testDatabaseUrl())("bookings and verification (database)", () => {
  let db: Db;
  let bookings: Bookings;
  let achievements: Achievements;
  let todayVN: () => Date;
  const USER = "test-user";
  const contact = { contactName: "Người thử", contactPhone: "0912345678" };
  const day = (offset: number) => new Date(todayVN().getTime() + offset * 86_400_000);

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    bookings = await import("@/lib/services/bookings");
    achievements = await import("@/lib/services/achievements");
    ({ todayVN } = await import("@/lib/format"));
  });

  afterAll(async () => {
    await db?.$disconnect();
  });

  let listingId: string;
  let placeId: string;
  beforeEach(async () => {
    const tables = await db.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);

    await db.user.create({ data: { id: USER, name: "Người thử" } });
    const provider = await db.provider.create({ data: { name: "Đơn vị thử", type: "tour_operator", verified: true } });
    const place = await db.place.create({
      data: { slug: "dinh-thu", name: "Đỉnh thử", kind: "peak", region: "Thử", lat: 22.6, lng: 103.6, altitude: 2800 },
    });
    placeId = place.id;
    const listing = await db.listing.create({
      data: {
        slug: "tour-thu",
        type: "tour",
        title: "Tour thử",
        description: "",
        basePrice: 1_000_000,
        attributes: {},
        providerId: provider.id,
        placeId,
      },
    });
    listingId = listing.id;
    await db.achievement.create({
      data: { code: "peak-dinh-thu", name: "Đỉnh thử", description: "", group: "peak", icon: "summit", rule: { kind: "peak", place: "dinh-thu" } },
    });
  });

  const departure = (date: Date, capacity: number, booked = 0) =>
    db.inventory.create({ data: { listingId, date, capacity, booked, price: 1_000_000 } });

  it("never sells more seats than the departure has, under concurrent requests", async () => {
    const inv = await departure(day(10), 3);
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () => bookings.createBooking(USER, { inventoryId: inv.id, quantity: 1, ...contact })),
    );
    const ok = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(ok).toHaveLength(3);
    expect(rejected.every((r) => r.reason.code === "sold_out")).toBe(true);
    expect((await db.inventory.findUniqueOrThrow({ where: { id: inv.id } })).booked).toBe(3);
  });

  it("says how many seats are left when asking for too many", async () => {
    const inv = await departure(day(10), 3, 2);
    await expect(bookings.createBooking(USER, { inventoryId: inv.id, quantity: 2, ...contact })).rejects.toMatchObject({
      code: "sold_out",
      message: "Ngày này chỉ còn 1 chỗ.",
    });
  });

  it("stores the total and a 30% deposit", async () => {
    const inv = await departure(day(10), 12);
    const b = await bookings.createBooking(USER, { inventoryId: inv.id, quantity: 3, ...contact });
    expect(b).toMatchObject({ status: "pending_deposit", total: 3_000_000, deposit: 900_000, quantity: 3 });
    expect(b.code).toMatch(/^LM-[A-HJ-NP-Z2-9]{6}$/);
  });

  it("releases seats exactly once when a booking is cancelled twice at the same time", async () => {
    const inv = await departure(day(10), 12, 5);
    const b = await bookings.createBooking(USER, { inventoryId: inv.id, quantity: 2, ...contact });
    const results = await Promise.allSettled([bookings.cancelBooking(USER, b.id), bookings.cancelBooking(USER, b.id)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await db.inventory.findUniqueOrThrow({ where: { id: inv.id } })).booked).toBe(5);
  });

  it("refuses departed trips and other users' bookings", async () => {
    const past = await departure(day(-3), 12);
    await expect(bookings.createBooking(USER, { inventoryId: past.id, quantity: 1, ...contact })).rejects.toMatchObject({ code: "departed" });

    const booking = await db.booking.create({
      data: { code: "LM-PAST22", userId: USER, total: 1, deposit: 1, ...contact, items: { create: { inventoryId: past.id, quantity: 1, unitPrice: 1 } } },
    });
    await expect(bookings.cancelBooking(USER, booking.id)).rejects.toMatchObject({ code: "departed" });
    await db.user.create({ data: { id: "someone-else", name: "Người khác" } });
    await expect(bookings.cancelBooking("someone-else", booking.id)).rejects.toMatchObject({ code: "not_found" });
  });

  it("turns a self-reported summit into a verified one when the deposit is confirmed", async () => {
    const past = await departure(day(-7), 12, 2);
    const booking = await db.booking.create({
      data: { code: "LM-VERIFY", userId: USER, total: 2, deposit: 1, ...contact, items: { create: { inventoryId: past.id, quantity: 2, unitPrice: 1 } } },
    });
    await db.post.create({
      data: {
        text: "Lên đỉnh",
        userId: USER,
        listingId,
        placeId,
        bookingId: booking.id,
        track: { create: { distanceKm: 10, elevationGain: 800, durationMin: 300, summitReached: true, line: {} } },
      },
    });
    const state = () => db.userAchievement.findFirst({ where: { userId: USER }, select: { verified: true, bookingId: true } });

    expect(await achievements.evaluateAchievements(USER)).toEqual([{ code: "peak-dinh-thu", name: "Đỉnh thử" }]);
    expect(await state()).toEqual({ verified: false, bookingId: null });

    await bookings.confirmDeposit(booking.id);
    expect(await state()).toEqual({ verified: true, bookingId: booking.id });

    await expect(bookings.confirmDeposit(booking.id)).rejects.toMatchObject({ code: "not_pending" });
    expect(await achievements.evaluateAchievements(USER)).toEqual([]); // idempotent
  });
});
