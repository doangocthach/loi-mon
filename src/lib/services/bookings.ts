import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { conflict, notFound } from "@/lib/errors";
import { todayVN } from "@/lib/format";
import { depositFor, MAX_SEATS_PER_BOOKING } from "@/lib/pricing";
import { syncAchievements } from "@/lib/services/achievements";
import { toPhoto, type Photo } from "@/lib/services/listings";
import type { BookingStatusValue } from "@/lib/types";
import { id, int, phoneVN, text } from "@/lib/validate";
import type { Prisma } from "@/generated/prisma/client";

const INCLUDE = {
  user: { select: { name: true } },
  items: {
    include: {
      inventory: {
        include: {
          listing: {
            select: {
              slug: true,
              title: true,
              place: { select: { name: true, region: true } },
              photos: { orderBy: { order: "asc" }, take: 1 },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.BookingInclude;

type BookingRow = Prisma.BookingGetPayload<{ include: typeof INCLUDE }>;

export type BookingView = {
  id: string;
  code: string;
  status: BookingStatusValue;
  total: number;
  deposit: number;
  quantity: number;
  unitPrice: number;
  /** Departure date (DATE column, UTC midnight). */
  date: Date;
  createdAt: Date;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  contactName: string;
  contactPhone: string;
  customer: string;
  tour: { slug: string; title: string; region: string; cover: Photo | null };
  departed: boolean;
  canCancel: boolean;
};

function toView(b: BookingRow): BookingView {
  // v1 sells one departure per booking, so the first item describes the trip.
  const item = b.items[0];
  const listing = item.inventory.listing;
  const departed = item.inventory.date < todayVN();
  return {
    id: b.id,
    code: b.code,
    status: b.status,
    total: b.total,
    deposit: b.deposit,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    date: item.inventory.date,
    createdAt: b.createdAt,
    confirmedAt: b.confirmedAt,
    cancelledAt: b.cancelledAt,
    contactName: b.contactName,
    contactPhone: b.contactPhone,
    customer: b.user.name,
    tour: {
      slug: listing.slug,
      title: listing.title,
      region: listing.place.region,
      cover: listing.photos[0] ? toPhoto(listing.photos[0]) : null,
    },
    departed,
    canCancel: b.status !== "cancelled" && !departed,
  };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to misread on the phone
async function newCode(tx: Prisma.TransactionClient) {
  for (;;) {
    const code = `LM-${Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;
    if (!(await tx.booking.findUnique({ where: { code }, select: { id: true } }))) return code;
  }
}

export async function createBooking(userId: string, input: Record<string, unknown>): Promise<BookingView> {
  const inventoryId = id(input.inventoryId, "ngày khởi hành");
  const quantity = int(input.quantity, "số người", { min: 1, max: MAX_SEATS_PER_BOOKING });
  const contactName = text(input.contactName, "họ tên", { min: 2, max: 80 });
  const contactPhone = phoneVN(input.contactPhone);

  const row = await db.$transaction(async (tx) => {
    const inv = await tx.inventory.findUnique({
      where: { id: inventoryId },
      include: { listing: { select: { published: true } } },
    });
    if (!inv || !inv.listing.published) throw notFound("Không tìm thấy lịch khởi hành này.");
    if (inv.date < todayVN()) throw conflict("departed", "Chuyến này đã khởi hành.");

    // Reserve seats atomically: the row lock makes concurrent bookings queue here,
    // and the condition is re-checked against the committed count.
    const reserved = await tx.$executeRaw`
      UPDATE "Inventory" SET "booked" = "booked" + ${quantity}
      WHERE "id" = ${inventoryId} AND "booked" + ${quantity} <= "capacity"`;
    if (reserved === 0) {
      const now = await tx.inventory.findUniqueOrThrow({ where: { id: inventoryId } });
      const left = Math.max(0, now.capacity - now.booked);
      throw conflict("sold_out", left === 0 ? "Ngày này vừa hết chỗ." : `Ngày này chỉ còn ${left} chỗ.`);
    }

    const total = inv.price * quantity;
    return tx.booking.create({
      data: {
        code: await newCode(tx),
        userId,
        contactName,
        contactPhone,
        total,
        deposit: depositFor(total),
        items: { create: { inventoryId, quantity, unitPrice: inv.price } },
      },
      include: INCLUDE,
    });
  });
  return toView(row);
}

export async function cancelBooking(userId: string, bookingId: string): Promise<BookingView> {
  const row = await db.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId }, include: INCLUDE });
    if (!b || b.userId !== userId) throw notFound("Không tìm thấy chuyến này.");
    if (b.status === "cancelled") throw conflict("already_cancelled", "Chuyến này đã hủy trước đó.");
    if (b.items.some((i) => i.inventory.date < todayVN())) {
      throw conflict("departed", "Chuyến đã khởi hành nên không hủy được. Liên hệ đơn vị tổ chức.");
    }

    // Conditional update: if two cancels race, only one flips the status and releases seats.
    const flipped = await tx.booking.updateMany({
      where: { id: bookingId, status: { not: "cancelled" } },
      data: { status: "cancelled", cancelledAt: new Date() },
    });
    if (flipped.count === 0) throw conflict("already_cancelled", "Chuyến này đã hủy trước đó.");

    for (const item of b.items) {
      await tx.$executeRaw`
        UPDATE "Inventory" SET "booked" = GREATEST("booked" - ${item.quantity}, 0)
        WHERE "id" = ${item.inventoryId}`;
    }
    return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: INCLUDE });
  });
  // Posts tied to a confirmed booking lose their verified status with it.
  if (row.confirmedAt) await syncAchievements(userId);
  return toView(row);
}

/** Admin: the deposit has arrived, so the seat is confirmed. */
export async function confirmDeposit(bookingId: string): Promise<BookingView> {
  const flipped = await db.booking.updateMany({
    where: { id: bookingId, status: "pending_deposit" },
    data: { status: "confirmed", confirmedAt: new Date() },
  });
  const row = await db.booking.findUnique({ where: { id: bookingId }, include: INCLUDE });
  if (!row) throw notFound("Không tìm thấy booking này.");
  if (flipped.count === 0) {
    throw conflict(
      "not_pending",
      row.status === "confirmed" ? "Booking này đã được xác nhận trước đó." : "Booking này đã hủy, không xác nhận được.",
    );
  }
  // Posts already written about this trip now count as verified.
  await syncAchievements(row.userId);
  return toView(row);
}

export async function listMyBookings(userId: string): Promise<BookingView[]> {
  const rows = await db.booking.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: INCLUDE });
  return rows.map(toView);
}

export async function listAllBookings(status: BookingStatusValue | null): Promise<BookingView[]> {
  const rows = await db.booking.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    include: INCLUDE,
  });
  return rows.map(toView);
}

export async function countBookingsByStatus(): Promise<Record<BookingStatusValue, number>> {
  const groups = await db.booking.groupBy({ by: ["status"], _count: { _all: true } });
  const out = { pending_deposit: 0, confirmed: 0, cancelled: 0 };
  for (const g of groups) out[g.status] = g._count._all;
  return out;
}

/** Name and phone from the user's latest booking, to prefill the next one. */
export async function lastContact(userId: string) {
  return db.booking.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { contactName: true, contactPhone: true },
  });
}
