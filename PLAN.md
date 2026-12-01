# Lối Mòn — web v1 build plan

## Progress
- [x] 1. Scaffold, schema, seed
- [x] 2. Tour list and tour page
- [x] 3. Booking flow, my bookings, admin confirm
- [x] 4. Posts with photos and GPX upload, feed, map
- [x] 5. Achievement engine and profile page
- [x] 6. Responsive pass, empty and error states, basic tests for booking and achievement rules

Decisions made during 1–2:
- Prisma 7 with `prisma-client` generator and the `pg` driver adapter; config in `prisma.config.ts`.
- Tours are addressed by `slug` (`/tour/[slug]`, `/api/tours/[slug]`).
- Tour-specific fields (days, difficulty, itinerary, elevation profile) live in `Listing.attributes`,
  validated by `parseTourAttributes` in `src/lib/types.ts`.
- Listings have photos (`ListingPhoto`, order 0 is the cover); post photos can carry a credit.
- Pages register in the `NAV` list in `src/components/SiteNav.tsx` (top links on wide
  screens, bottom tab bar on phones).

Decisions made during 3–6:
- Node 22 (`.nvmrc`); Prisma 7 needs ^20.19, ^22.12 or >=24.
- Every write in the UI calls the same `/api/*` route the mobile app will use, then
  refreshes the page. Errors are `{ error, code }` with a Vietnamese message
  (`ServiceError` in `src/lib/errors.ts`, wrapper `api()` in `src/lib/api.ts`).
- Booking: seats are reserved with one conditional `UPDATE … WHERE booked + n <= capacity`
  in the transaction; cancel flips status conditionally so seats are released once.
  Deposit = 30% rounded up to 1.000 đ (`src/lib/pricing.ts`). No add-ons (porter) in v1.
- `/admin` is guarded by one shared password, `ADMIN_KEY` (cookie, or Bearer header).
- Uploads: Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, else `public/uploads` in dev.
  The browser uploads directly with a short-lived token (Vercel's 4.5 MB body limit).
  Photos are re-encoded in the browser to JPEG ≤ 2560 px, which strips EXIF location.
- GPX: `@tmcw/togeojson` + `@xmldom/xmldom`. Summit detection checks every peak, so a post
  without a tour still gets a place. `Track.startedAt` drives seasonal achievements.
- A post links to the author's booking only if that departure has already happened.
- Achievements are recomputed from scratch (idempotent) after post create/delete and
  booking confirm/cancel, so they can also be revoked. Rules are pure functions in
  `src/lib/achievement-rules.ts`. Single-post achievements are dated by the trip.
- No comments in v1.
- Tests: Vitest. Unit tests for pricing, validation, GPX maths and achievement rules;
  integration tests for bookings and verification on `TEST_DATABASE_URL` (name must end
  in `_test`; it is wiped).

## Goal
Web app for booking trekking tours in Vietnam, with trip logs (status + photos + GPS)
and achievements. Web first, mobile later. Data model must support other listing
types later (homestay, pit stop), but v1 UI only ships tours.

## Stack
- Next.js (App Router) + TypeScript + Tailwind, UI text in Vietnamese
- Postgres + Prisma
- File uploads behind a `storage` interface (local disk in dev, S3-compatible later)
- Leaflet + OpenStreetMap for maps; a maintained GPX parser
- All business logic in `src/lib/services/*`, exposed through route handlers under
  `/api/*`, so a mobile app can reuse the API later

## Out of scope for v1
Login, real payments, live GPS recording, homestay and pit stop UI, notifications,
follow/friends. Use `getCurrentUser()` returning the seeded demo user everywhere, so
auth can be swapped in later without touching pages.

## Pages
- `/` tour list: filter by difficulty, sort by price, altitude, distance
- `/tour/[slug]`: details, elevation profile, itinerary, provider with verified
  badge, booking form with departures and slots left, posts for this tour
- `/nhat-ky` feed: create post (text, photos, GPX upload, attach tour), like
- `/ho-so` profile: achievements (earned and locked), stats, own posts
- `/chuyen-cua-toi`: my bookings, cancel
- `/admin`: list bookings, mark deposit received (confirms booking)

## Rules
- Booking: check capacity and increment `booked` inside one DB transaction.
  Deposit is 30% of total. Cancelling releases the slots.
- GPX: parse on upload, compute distance, elevation gain, duration, store a
  simplified line for the map. `summitReached` = any point within 150 m of the
  Place coordinates.
- Achievements: evaluate after a post with a track is created and after a booking
  is confirmed. Rule shapes: `AchievementRule` in `src/lib/types.ts`.
  - `verified = true` when the post is linked to a confirmed booking for a
    listing at that Place; otherwise self-reported

## Working rules for each session
- One milestone per session; stop and report when done.
- Keep logic in services, pages stay thin.
- Run `npm run typecheck` and `npm run build` before reporting.

## Visual direction
Modern and minimal: white background, bright green for primary actions and selected
states (always with dark green text on it), orange for icons, markers and urgency
badges. Real photos everywhere a place is described, never flat drawings. One font:
Be Vietnam Pro. Tokens live in `src/app/globals.css`; reuse them, don't add new colors.
Avoid all-caps labels.
