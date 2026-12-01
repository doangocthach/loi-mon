// Booking money rules. No database imports: the booking form uses these in the browser too.

export const DEPOSIT_PERCENT = 30;
export const MAX_SEATS_PER_BOOKING = 12;

/** 30% of the total, rounded up to the next 1.000 đ. Integer maths, so no float drift. */
export const depositFor = (total: number) => Math.ceil((total * DEPOSIT_PERCENT) / 100_000) * 1000;
