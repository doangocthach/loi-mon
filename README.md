# Lối Mòn

Trekking tour booking with trip logs and achievements. Web v1.
Full plan, progress and decisions: see `PLAN.md`.

## Run locally

Needs Node 22 (`nvm use` reads `.nvmrc`) and Postgres 14+. One way to get Postgres:

```bash
docker run -d --name loimon-pg -p 127.0.0.1:5432:5432 \
  -e POSTGRES_USER=loimon -e POSTGRES_PASSWORD=<choose one> -e POSTGRES_DB=loimon \
  -v loimon-pgdata:/var/lib/postgresql/data postgres:17-alpine
docker exec loimon-pg psql -U loimon -c "create database loimon_test"   # for npm test
```

Then:

```bash
cp .env.example .env          # set DATABASE_URL, TEST_DATABASE_URL, ADMIN_KEY
npm install                   # also runs `prisma generate`
npx prisma migrate dev        # applies prisma/migrations
npm run db:seed               # wipes and reloads sample data
npm run dev                   # http://localhost:3000
npm test                      # unit tests, plus integration tests if TEST_DATABASE_URL is set
```

In dev, uploaded photos and GPX files go to `public/uploads` (gitignored). `/admin` asks
for `ADMIN_KEY`.

## Deploy (Vercel)

- `vercel-build` runs `prisma migrate deploy` before `next build`.
- Environment variables:
  - `DATABASE_URL`; optionally `DATABASE_URL_POOLED` (app queries) and
    `DATABASE_URL_UNPOOLED` (migrations) when the provider has a pooler
  - `ADMIN_KEY`: a long random string; admin pages stay locked without it
  - `BLOB_READ_WRITE_TOKEN`: create a Blob store under Storage and connect it to the
    project. Uploads fail in production without it.
- The hosted database starts empty. Seed it once from your machine with the same direct
  (non-pooled) `postgres://` URL migrations use, i.e. `DATABASE_URL_UNPOOLED` if set,
  else `DATABASE_URL`: `DATABASE_URL=<that url> npm run db:seed` (this wipes it first).

## Structure

```
prisma/schema.prisma          data model (generic Listing / Inventory / Booking)
prisma/seed.ts                8 peaks, 4 providers, departures, posts, 17 achievements, a demo trip
src/lib/services/*            business logic, shared by pages and API
  listings.ts                 tours
  bookings.ts                 reserve, cancel, confirm deposit
  posts.ts                    shared posts (Khám phá), feed, likes
  users.ts                    profiles, follows, suggestions
  programs.ts                 training programs (giáo án)
src/lib/programs.ts           program shapes, session catalogue, validation, load maths (pure)
src/components/program/*      drag-and-drop builder, session editor, program visuals
  achievements.ts             evaluate and store achievements, profile data
src/lib/achievement-rules.ts  rule evaluation (pure)
src/lib/tracks.ts             GPX parsing and track maths (pure)
src/lib/storage.ts            uploads: Vercel Blob or local disk
src/lib/admin.ts              ADMIN_KEY check
src/lib/current-user.ts       demo user until login exists
src/lib/types.ts              JSON shapes: TourAttributes, AchievementRule
src/app/api/*                 JSON API for the future mobile app
src/app/*                     pages
src/components/*              UI pieces
test/*                        Vitest
```

## API

All errors are `{ error, code }`; `error` is a Vietnamese message safe to show.

Tours
- `GET /api/tours?difficulty=1|2|3&sort=suggested|price|altitude|distance`
- `GET /api/tours/:slug` (posts: use `GET /api/posts?tour=:slug`)

Bookings
- `GET /api/bookings`: current user's bookings
- `POST /api/bookings { inventoryId, quantity, contactName, contactPhone }` → 201 `{ booking }`, 409 `sold_out`
- `POST /api/bookings/:id/cancel`

Journal
- `POST /api/uploads { kind: "photo"|"gpx", contentType, size }` → `{ ticket }`, then send the file
  as the ticket says (`vercel-blob`: `put()` from `@vercel/blob/client` with `ticket.token`;
  `local`: `PUT ticket.uploadUrl`)
- `GET /api/posts?cursor=&tour=:slug&author=:userId&feed=following|programs&limit=10` → `{ posts, nextCursor }`
- `POST /api/posts { text, photos: [{ url, alt }], gpxUrl, tour, program, visibility }` → 201 `{ post, achievements }`
  (`program`: id of one of your own published programs)
- `GET /api/posts/:id`, `DELETE /api/posts/:id`
- `PUT /api/posts/:id/like`, `DELETE /api/posts/:id/like`

Programs (giáo án)
- `GET /api/programs?mine=1&creator=:userId` → `{ programs }` (summaries)
- `POST /api/programs { title, summary, sport, level, priceVnd, theme, structure, published? }` → 201 `{ program }`
- `GET /api/programs/:id` (published, or your own draft), `PUT /api/programs/:id`, `DELETE /api/programs/:id`
- `structure`: `ProgramStructure` in `src/lib/programs.ts`

Profile and follows
- `GET /api/me` → `{ user, stats }`
- `GET /api/me/achievements`
- `GET /api/users/:id` → `{ profile, stats, achievements }` (earned only for other people)
- `PUT /api/users/:id/follow`, `DELETE /api/users/:id/follow` → `{ following, followers }`

Admin (cookie from `/admin`, or `Authorization: Bearer <ADMIN_KEY>`)
- `POST /api/admin/session { key }`, `DELETE /api/admin/session`
- `GET /api/admin/bookings?status=pending_deposit|confirmed|cancelled` → `{ bookings, counts }`
- `POST /api/admin/bookings/:id/confirm`

## Notes

- Providers, prices, posts and users are fictional. Peak coordinates are real summits
  (sources in `prisma/seed.ts`), because summit detection uses a 150 m radius. Ngũ Chỉ Sơn
  is placed from terrain data only and Lảo Thẩn from one source: confirm both with real
  GPS tracks before launch.
- There is no login: every visitor acts as the same seeded demo user, and `/admin` is one
  shared password. Swap `getCurrentUser()` for real sessions before opening it up.
- Uploaded files get unguessable but public URLs, including photos on private posts.
  Files uploaded for a post that is never published are not cleaned up yet.
- Maps use the public OpenStreetMap tile server, which is fine for a demo; use a tile
  provider before real traffic (OSM's tile usage policy).
- `Inventory.booked` in the seed includes seats sold outside the app.
- Tour difficulty lives in `Listing.attributes` (JSON) and is filtered in code.
  Move it to a column if the catalog grows into the thousands.
- Photos are Unsplash samples (free under the Unsplash License), credited in
  `ListingPhoto.credit`. They show mountain scenery in general, not necessarily the
  named peak. Replace them with operators' own photos before launch.
- Fonts load from Google Fonts at runtime, with system fallbacks.
