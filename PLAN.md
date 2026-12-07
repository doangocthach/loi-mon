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
- Social is one-way follow (`Follow` table), no friend requests. "Đang theo dõi" shows
  posts by people you follow. The feed is called Khám phá, posts are "bài chia sẻ".
- Training programs ("giáo án") are built in the app, not uploaded as sheets. A program is
  weeks × 7 days × up to 3 sessions; a session is a typed block (easy, long, interval, hill,
  hike, strength, mobility, rest) made of steps (warm-up, steady, interval reps, cool-down),
  each with minutes and an intensity zone 1–5. The whole tree is one JSON column
  (`Program.structure`), validated by `parseStructure` in `src/lib/programs.ts`.
  Visuals: a session's "shape" (bar width = time, height = zone) and a weekly load chart
  (minutes × zone). Builder: @dnd-kit (mouse, long-press touch, keyboard with Space), undo,
  autosave after the first save. Payments and "start this program" are not built yet.
- Trainers attach their own published program to a Khám phá post (`Post.programId`,
  set null if the program is deleted; hidden from others while unpublished). Khám phá has
  a "Giáo án" tab; program pages and the builder link to a composer with it preselected.
- No `loading.tsx` at the app root: a root Suspense boundary makes pages stream before
  `notFound()`/`redirect()` run, so they answered 200. Skeletons live on /kham-pha,
  /ho-so and /chuyen-cua-toi only.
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
friend requests, comments. (One-way follow is in.) Use `getCurrentUser()` returning the seeded demo user everywhere, so
auth can be swapped in later without touching pages.

## Pages
- `/` tour list: filter by difficulty, sort by price, altitude, distance
- `/tour/[slug]`: details, elevation profile, itinerary, provider with verified
  badge, booking form with departures and slots left, posts for this tour
- `/kham-pha` Khám phá (was `/nhat-ky`, which redirects): create post (text, photos, GPX,
  attach tour), like, tabs "Tất cả" / "Đang theo dõi", follow suggestions
- `/u/[id]` someone's profile: follow button, followers, earned achievements, programs, posts
- `/giao-an` training programs; `/giao-an/tao` drag-and-drop builder (blank or from a
  template), `/giao-an/[id]/sua` edit (owner only), `/giao-an/[id]` public view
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
Sharp and soft at once, in the spirit of marketplace/travel apps like Fiverr and
Traveloka (inspiration only; no copying their branding): crisp extra-bold type and
12–20 px corners, with depth from gradients, glass (semi-transparent, blurred) panels
on photos and layered shadows. Never flat or monotone.
- Primary actions and selected states: green → teal gradient with dark green text and a
  soft glow. Highlights (summits, seats left, likes): orange → amber gradient.
- Dark "night" green gradient bands for contrast (hero panels, booking price header,
  profile cover, footer), with blurred colour glows. Gradient text only on dark
  backgrounds; on white use solid deep green (contrast).
- White cards with layered shadows; hover lifts cards slightly.
- Real photos everywhere a place is described, never flat drawings. One font:
  Be Vietnam Pro (400–800). Avoid all-caps labels.
- Tokens and shared classes (`card`, `glass`, `glass-dark`, `btn btn-primary|secondary|glass`,
  `chip`, `eyebrow`, `field`, `bg-grad-*`, `text-grad-*`, `shadow-card|lift|glow|sun`) live
  in `src/app/globals.css`; reuse them instead of one-off colours.
