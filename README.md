# Lối Mòn

Trekking tour booking with trip logs and achievements. Web v1.
Full plan and progress: see `PLAN.md`.

## Run locally

Needs Node 20+ and Postgres 14+.

```bash
cp .env.example .env          # set DATABASE_URL
npm install                   # also runs `prisma generate`
npx prisma migrate dev --name init
npm run db:seed               # wipes and reloads sample data
npm run dev                   # http://localhost:3000
```

The first migration is not committed. `migrate dev --name init` creates it from
`prisma/schema.prisma`; commit the generated `prisma/migrations` folder after that.

## Structure

```
prisma/schema.prisma        data model (generic Listing / Inventory / Booking)
prisma/seed.ts              8 peaks, 4 providers, photos, departures, posts, 17 achievements
src/lib/db.ts               Prisma client (pg driver adapter)
src/lib/current-user.ts     demo user until login exists
src/lib/types.ts            JSON shapes: TourAttributes, AchievementRule
src/lib/services/*          business logic, shared by pages and API
src/app/api/*               JSON API for the future mobile app
src/app/*                   pages
src/components/*            UI pieces (tour card, gallery, elevation chart)
src/lib/site.ts             home page hero photo
```

## API so far

- `GET /api/tours?difficulty=1|2|3&sort=suggested|price|altitude|distance`
- `GET /api/tours/:slug`

## Notes

- All sample data is fictional. Peak coordinates are approximate; check them before
  turning on summit detection (milestone 4), which uses a 150 m radius.
- `Inventory.booked` in the seed includes seats sold outside the app.
- Tour difficulty lives in `Listing.attributes` (JSON) and is filtered in code.
  Move it to a column if the catalog grows into the thousands.
- Photos are Unsplash samples (free under the Unsplash License), credited in
  `ListingPhoto.credit`. They show mountain scenery in general, not necessarily the
  named peak. Replace them with operators' own photos before launch, and add your
  storage host to `images.remotePatterns` in `next.config.ts`.
- Fonts load from Google Fonts at runtime, with system fallbacks.
