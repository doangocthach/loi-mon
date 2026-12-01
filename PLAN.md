# Lối Mòn — web v1 build plan

## Progress
- [x] 1. Scaffold, schema, seed
- [x] 2. Tour list and tour page
- [x] 3. Booking flow, my bookings, admin confirm
- [ ] 4. Posts with photos and GPX upload, feed, map
- [ ] 5. Achievement engine and profile page
- [ ] 6. Responsive pass, empty and error states, basic tests for booking and achievement rules

Decisions made during 1–2:
- Prisma 7 with `prisma-client` generator and the `pg` driver adapter; config in `prisma.config.ts`.
- Tours are addressed by `slug` (`/tour/[slug]`, `/api/tours/[slug]`).
- Tour-specific fields (days, difficulty, itinerary, elevation profile) live in `Listing.attributes`,
  validated by `parseTourAttributes` in `src/lib/types.ts`.
- Listings have photos (`ListingPhoto`, order 0 is the cover); post photos can carry a credit.
- Pages register in the `NAV` list in `src/app/layout.tsx` as they are built.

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
- `/` tour list: filter by difficulty, sort by price, altitude, distance (done)
- `/tour/[slug]`: details, elevation profile, itinerary, provider with verified
  badge, departures with slots left, posts for this tour (done); booking form (3)
- `/nhat-ky` feed: create post (text, photos, GPX upload, attach tour), like (4)
- `/ho-so` profile: achievements (earned and locked), stats, own posts (5)
- `/chuyen-cua-toi`: my bookings, cancel (3)
- `/admin`: list bookings, mark deposit received (confirms booking) (3)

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
