// Sample data for local development. Wipes all tables first.
// Run with the app's own Prisma client (src/lib/db.ts) so the achievement engine can run at the end.
// Providers, licence numbers, prices and posts are fictional; photos are Unsplash samples.
// Peak coordinates are real summits (checked 2026-12, see the comment above PEAKS).
import "dotenv/config";
import { db } from "../src/lib/db";
import { depositFor } from "../src/lib/pricing";
import { evaluateAchievements } from "../src/lib/services/achievements";
import { seedPrograms } from "./seed-programs";
import type { AchievementRule, Difficulty, TourAttributes } from "../src/lib/types";

// Deterministic pseudo-random helpers so every seed run produces the same shapes.
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function wobble(seed: number) {
  const r = rng(seed);
  const waves = [0, 1, 2, 3].map((i) => [r() * 6.28, (i + 1) * (1.2 + r()), 1 / (i + 1)] as const);
  return (x: number) => waves.reduce((s, [p, f, m]) => s + Math.sin(p + x * f * 6.28) * m, 0) / 2;
}
function elevationProfile(start: number, summit: number, seed: number, n = 48) {
  const w = wobble(seed);
  const raw = Array.from({ length: n + 1 }, (_, i) => {
    const x = i / n;
    return Math.pow(Math.sin(Math.PI * x), 0.85) * (1 + 0.07 * w(x));
  });
  const max = Math.max(...raw);
  return raw.map((v) => Math.round(start + ((summit - start) * v) / max));
}
/** Synthetic route from a trailhead ~3–4 km away up to the summit, as a GeoJSON LineString. */
function sampleLine(lat: number, lng: number, seed: number) {
  const w = wobble(seed);
  const start = [lng - 0.03, lat - 0.02];
  const coords = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30;
    const o = w(t) * 0.004 * Math.sin(Math.PI * t);
    return [+(start[0] + (lng - start[0]) * t + o).toFixed(5), +(start[1] + (lat - start[1]) * t - o).toFixed(5)];
  });
  return { type: "LineString", coordinates: coords };
}
function itinerary(days: number, region: string, start: number, summit: number) {
  const camp = Math.round((start + (summit - start) * 0.65) / 50) * 50;
  const n = (v: number) => v.toLocaleString("vi-VN");
  const out = [`Xe đêm từ Hà Nội, sáng tới ${region}. Leo từ ${n(start)} m lên lán nghỉ ở khoảng ${n(camp)} m.`];
  if (days === 3) out.push(`Dậy sớm lên đỉnh ${n(summit)} m, ăn trưa trên đường, chiều về lại lán.`);
  out.push(
    days === 3
      ? "Xuống núi theo đường khác, tắm lá thuốc rồi lên xe về Hà Nội."
      : `Dậy 4 giờ 30 lên đỉnh ${n(summit)} m đón bình minh, xuống núi và về Hà Nội trong tối.`,
  );
  return out;
}
function todayVN() {
  const s = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  return new Date(`${s}T00:00:00.000Z`);
}
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
function nextFriday(from: Date) {
  const diff = (5 - from.getUTCDay() + 7) % 7 || 7;
  return addDays(from, diff);
}

const PROVIDERS = [
  { id: "prov-may-ngan", name: "Mây Ngàn Trekking", licenseNumber: "SAMPLE-0001" },
  { id: "prov-ban-may", name: "Bản Mây Adventure", licenseNumber: "SAMPLE-0002" },
  { id: "prov-doc-da", name: "Dốc Đá Outdoor", licenseNumber: "SAMPLE-0003" },
  { id: "prov-suong-som", name: "Sương Sớm Trek", licenseNumber: "SAMPLE-0004" },
];

type PeakSeed = {
  slug: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
  altitude: number;
  start: number;
  days: number;
  distanceKm: number;
  difficulty: Difficulty;
  price: number;
  provider: number;
  seed: number;
  blurb: string;
  /** Seats already sold outside the app, per departure. */
  presold: number[];
};

// Summit coordinates matter: a track counts as reaching the summit within 150 m of them.
// Sources (checked against SRTM/ASTER elevation around each point):
// - OpenStreetMap natural=peak nodes: ta-lien-son 10767551657, samu 11336022692 (Phu Chiêm Ban),
//   ky-quan-san 4643533611, ta-xua 10290384601 (Phu Sa Phìn), nhiu-co-san 8101025699,
//   lung-cung 4642545219.
// - lao-than: kamesteps.com trekking guide; an unnamed OSM peak (4643534182) is 67 m away.
// - ngu-chi-son: highest terrain on the Sa Pa / Tam Đường ridge (SRTM 2,811 m). The OSM node
//   named Ngũ Chỉ Sơn (11621998449) sits on ground ~2,580 m high, so it was not used.
//   Confirm with a real GPS track before relying on it.
const PEAKS: PeakSeed[] = [
  { slug: "lao-than", name: "Lảo Thẩn", region: "Y Tý", lat: 22.61042, lng: 103.68654, altitude: 2860, start: 2100, days: 2, distanceKm: 16, difficulty: 1, price: 2350000, provider: 0, seed: 3, presold: [6, 3, 0], blurb: "Đường dễ nhất trong các đỉnh trên 2.800 m, hợp với người leo lần đầu. Mùa khô hay có biển mây lúc bình minh." },
  { slug: "ta-lien-son", name: "Tả Liên Sơn", region: "Tam Đường", lat: 22.46323, lng: 103.55611, altitude: 2996, start: 1700, days: 2, distanceKm: 22, difficulty: 2, price: 2850000, provider: 1, seed: 7, presold: [8, 2, 0], blurb: "Gần như cả tuyến đi trong rừng nguyên sinh phủ rêu. Ít khi có biển mây ở đỉnh, đổi lại rừng rất đẹp." },
  { slug: "samu", name: "Samu", region: "Bắc Yên", lat: 21.35447, lng: 104.42998, altitude: 2765, start: 1500, days: 3, distanceKm: 30, difficulty: 3, price: 3600000, provider: 2, seed: 12, presold: [9, 4], blurb: "Tuyến dài, nhiều đoạn rừng rêu và bãi đá. Cần thể lực tốt và đã từng leo ít nhất hai đỉnh." },
  { slug: "ky-quan-san", name: "Ky Quan San", region: "Bát Xát", lat: 22.50714, lng: 103.58768, altitude: 3046, start: 1900, days: 3, distanceKm: 30, difficulty: 3, price: 3450000, provider: 0, seed: 21, presold: [12, 7, 0], blurb: "Sống lưng núi dài và thoáng, đón bình minh ở Núi Muối. Ngày lên đỉnh đi khoảng mười tiếng." },
  { slug: "ta-xua", name: "Tà Xùa", region: "Trạm Tấu", lat: 21.4089, lng: 104.32555, altitude: 2865, start: 1400, days: 3, distanceKm: 26, difficulty: 2, price: 2950000, provider: 3, seed: 30, presold: [5, 0], blurb: "Đi qua đồi cỏ cháy, rừng trúc và mỏm đầu rùa. Leo cao tổng cộng nhiều nên chia ba ngày." },
  { slug: "nhiu-co-san", name: "Nhìu Cồ San", region: "Bát Xát", lat: 22.58402, lng: 103.58326, altitude: 2965, start: 1900, days: 2, distanceKm: 24, difficulty: 2, price: 2750000, provider: 1, seed: 41, presold: [4, 0], blurb: "Có đoạn đường đá cổ và thác Rồng. Tháng mười hai đến tháng hai có thể gặp băng tuyết." },
  { slug: "ngu-chi-son", name: "Ngũ Chỉ Sơn", region: "Sa Pa", lat: 22.3993, lng: 103.7546, altitude: 2858, start: 2000, days: 2, distanceKm: 14, difficulty: 3, price: 3200000, provider: 2, seed: 52, presold: [8, 6], blurb: "Ngắn nhưng dốc, nhiều đoạn bám thang gỗ và dây. Không hợp với người sợ độ cao." },
  { slug: "lung-cung", name: "Lùng Cúng", region: "Mù Cang Chải", lat: 21.9025, lng: 104.23087, altitude: 2913, start: 1600, days: 2, distanceKm: 22, difficulty: 2, price: 2900000, provider: 3, seed: 63, presold: [3, 0], blurb: "Rừng táo mèo, đồi cỏ và đỉnh rộng nhìn bốn phía. Đường mòn rõ, ít đoạn khó." },
];


// Sample photos, free under the Unsplash License. They show mountain scenery in general,
// not necessarily the named peak. Replace with operators' own photos before launch.
type Photo = { id: string; alt: string; by: string; profile: string };
const U = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=2000&q=80`;
const PHOTOS = {
  peaksSunCloud: { id: "photo-1761489647869-f012f0105c9d", alt: "Dãy núi đón nắng sớm trên biển mây", by: "Nguyen Bui", profile: "renichinguyen" },
  sunriseClouds: { id: "photo-1761489646315-1b428da4664d", alt: "Bình minh trên biển mây nhìn từ điểm cao", by: "Nguyen Bui", profile: "renichinguyen" },
  peaksWarm: { id: "photo-1761489647041-b0ce59f95c77", alt: "Những đỉnh núi lởm chởm trong nắng chiều", by: "Nguyen Bui", profile: "renichinguyen" },
  rangeAboveClouds: { id: "photo-1761489543775-424d9bf4141f", alt: "Dãy núi nhô lên khỏi lớp mây", by: "Nguyen Bui", profile: "renichinguyen" },
  woodenSteps: { id: "photo-1761489647272-ad836f95546d", alt: "Bậc gỗ dẫn lên sườn núi đá", by: "Nguyen Bui", profile: "renichinguyen" },
  mistyForest: { id: "photo-1761489251294-75f572aa5740", alt: "Mây mù phủ thung lũng rừng dốc", by: "Nguyen Bui", profile: "renichinguyen" },
  mistyGreen: { id: "photo-1761489251169-41c168ac6c0c", alt: "Núi rừng xanh dưới trời trong", by: "Nguyen Bui", profile: "renichinguyen" },
  valleySunset: { id: "photo-1694152363060-cc26bde73872", alt: "Hoàng hôn trên thung lũng xanh", by: "Denis Sobnakov", profile: "sobden" },
  hillsideGreen: { id: "photo-1694152362587-99d77d21793b", alt: "Sườn đồi cỏ xanh", by: "Denis Sobnakov", profile: "sobden" },
  foggyValley: { id: "photo-1681347202099-24111eb26c21", alt: "Thung lũng và dãy núi trong sương", by: "Micah Camper", profile: "m_camper" },
  lushHill: { id: "photo-1732098407342-6b6a05e3da3d", alt: "Đồi cỏ xanh mướt", by: "Vivu Vietnam", profile: "bttsg" },
  aerialValley: { id: "photo-1731119347526-a51ad22763cd", alt: "Thung lũng xanh nhìn từ trên cao", by: "Vivu Vietnam", profile: "bttsg" },
  terraces: { id: "photo-1570366583862-f91883984fde", alt: "Ruộng bậc thang và bản làng giữa thung lũng", by: "Krisztian Tabori", profile: "ktabori" },
  summitGroup: { id: "photo-1694083031889-19cbe295035d", alt: "Nhóm người đứng trên đỉnh núi", by: "Vivu Vietnam", profile: "bttsg" },
} satisfies Record<string, Photo>;
type PhotoKey = keyof typeof PHOTOS;

const GALLERY: Record<string, PhotoKey[]> = {
  "lao-than": ["sunriseClouds", "rangeAboveClouds", "summitGroup"],
  "ta-lien-son": ["mistyForest", "mistyGreen", "foggyValley"],
  samu: ["foggyValley", "aerialValley", "mistyForest"],
  "ky-quan-san": ["peaksWarm", "peaksSunCloud", "rangeAboveClouds"],
  "ta-xua": ["valleySunset", "hillsideGreen", "sunriseClouds"],
  "nhiu-co-san": ["mistyGreen", "terraces", "woodenSteps"],
  "ngu-chi-son": ["woodenSteps", "peaksWarm", "summitGroup"],
  "lung-cung": ["lushHill", "terraces", "valleySunset"],
};
const photoData = (k: PhotoKey) => ({
  url: U(PHOTOS[k].id),
  alt: PHOTOS[k].alt,
  credit: `${PHOTOS[k].by} / Unsplash`,
  creditUrl: `https://unsplash.com/@${PHOTOS[k].profile}`,
});

const INCLUDED = [
  "Porter địa phương dẫn đường và nấu ăn",
  "Lán nghỉ, túi ngủ, các bữa ăn trên núi",
  "Xe khứ hồi từ Hà Nội",
  "Bảo hiểm du lịch do đơn vị tổ chức mua",
];

const USERS = [
  { id: "demo-user", name: "Người dùng thử", bio: "Tài khoản dùng thử của Lối Mòn." },
  { id: "user-minh-anh", name: "Minh Anh", bio: "Mới leo đỉnh đầu tiên, mê biển mây." },
  { id: "user-quan", name: "Quân", bio: "Cuối tuần nào cũng tìm một con dốc." },
  { id: "user-ha-my", name: "Hà My", bio: "Rừng rêu, mưa phùn và cà phê nóng ở lán." },
  { id: "user-duc", name: "Đức", bio: "Chụp ảnh núi, thích tuyến ngắn mà dốc." },
];

// One-way follows. The demo user follows Minh Anh so "Đang theo dõi" isn't empty.
const FOLLOWS: [follower: string, followed: string][] = [
  ["demo-user", "user-minh-anh"],
  ["user-minh-anh", "user-quan"],
  ["user-quan", "user-minh-anh"],
  ["user-ha-my", "user-minh-anh"],
  ["user-duc", "user-quan"],
  ["user-ha-my", "demo-user"],
];

const POSTS: { user: string; peak: string; daysAgo: number; km: number; gain: number; min: number; photo: PhotoKey; text: string }[] = [
  { user: "user-minh-anh", peak: "lao-than", photo: "rangeAboveClouds", daysAgo: 2, km: 16.4, gain: 790, min: 460, text: "Lần đầu leo núi, chọn Lảo Thẩn là đúng. 5 giờ sáng lên tới đỉnh thì mây phủ kín thung lũng. Đoạn cuối gió to, nhớ mang áo gió." },
  { user: "user-quan", peak: "ky-quan-san", photo: "peaksSunCloud", daysAgo: 5, km: 29.8, gain: 1320, min: 970, text: "Ngày hai đi mười tiếng, đầu gối biểu tình. Bù lại sống lưng khủng long lúc 6 giờ sáng thì không ảnh nào tả hết. Porter nấu ăn rất ngon." },
  { user: "user-ha-my", peak: "ta-lien-son", photo: "mistyGreen", daysAgo: 7, km: 21.9, gain: 1310, min: 665, text: "Rừng rêu đẹp như phim. Trời mưa nhẹ nên đường trơn, ai đi tuần này nhớ mang gậy và giày có gai." },
  { user: "user-duc", peak: "ngu-chi-son", photo: "woodenSteps", daysAgo: 14, km: 13.6, gain: 900, min: 570, text: "Ngắn mà không dễ. Mấy đoạn thang gỗ dựng đứng phải bám dây, đi găng tay sẽ đỡ hơn nhiều." },
];

const ACHIEVEMENTS: { code: string; name: string; description: string; group: "peak" | "collection" | "cumulative" | "season" | "milestone"; icon: string; rule: AchievementRule }[] = [
  ...PEAKS.map((p) => ({
    code: `peak-${p.slug}`,
    name: p.name,
    description: `Lên tới đỉnh ${p.name}, ${p.altitude.toLocaleString("vi-VN")} m.`,
    group: "peak" as const,
    icon: "summit",
    rule: { kind: "peak", place: p.slug } as AchievementRule,
  })),
  { code: "set-bat-xat", name: "Ba đỉnh Bát Xát", description: "Lên đủ Lảo Thẩn, Ky Quan San và Nhìu Cồ San.", group: "collection", icon: "ridge", rule: { kind: "collection", places: ["lao-than", "ky-quan-san", "nhiu-co-san"] } },
  { code: "set-all", name: "Đủ tám đỉnh", description: "Lên đủ tám đỉnh đang có tour trên Lối Mòn.", group: "collection", icon: "ridge", rule: { kind: "collection", places: PEAKS.map((p) => p.slug) } },
  { code: "gain-5000", name: "5.000 m leo cao", description: "Cộng dồn 5.000 m leo cao từ các track.", group: "cumulative", icon: "stack", rule: { kind: "cumulative", metric: "elevationGain", target: 5000 } },
  { code: "distance-100", name: "100 km đường núi", description: "Cộng dồn 100 km từ các track.", group: "cumulative", icon: "stack", rule: { kind: "cumulative", metric: "distanceKm", target: 100 } },
  { code: "season-rhodo", name: "Mùa đỗ quyên", description: "Lên một đỉnh bất kỳ vào tháng ba hoặc tháng tư.", group: "season", icon: "flower", rule: { kind: "season", place: null, months: [3, 4] } },
  { code: "season-frost", name: "Mùa băng tuyết", description: "Lên một đỉnh bất kỳ từ tháng mười hai đến tháng hai.", group: "season", icon: "snow", rule: { kind: "season", place: null, months: [12, 1, 2] } },
  { code: "first-summit", name: "Đỉnh đầu tiên", description: "Lên tới đỉnh đầu tiên có track GPS.", group: "milestone", icon: "flag", rule: { kind: "milestone", event: "first_summit" } },
  { code: "first-verified", name: "Chuyến đã xác minh", description: "Đi một tour đặt qua Lối Mòn và chia sẻ chuyến đi kèm track GPS.", group: "milestone", icon: "check", rule: { kind: "milestone", event: "first_verified" } },
  { code: "posts-5", name: "Người kể chuyện", description: "Chia sẻ 5 bài trên Khám phá.", group: "milestone", icon: "pen", rule: { kind: "milestone", event: "posts", count: 5 } },
];

async function main() {
  // Wipe in dependency order.
  await db.userAchievement.deleteMany();
  await db.follow.deleteMany();
  await db.program.deleteMany();
  await db.listingPhoto.deleteMany();
  await db.like.deleteMany();
  await db.track.deleteMany();
  await db.postPhoto.deleteMany();
  await db.post.deleteMany();
  await db.bookingItem.deleteMany();
  await db.booking.deleteMany();
  await db.inventory.deleteMany();
  await db.listing.deleteMany();
  await db.place.deleteMany();
  await db.provider.deleteMany();
  await db.achievement.deleteMany();
  await db.user.deleteMany();

  await db.user.createMany({ data: USERS });
  await db.follow.createMany({ data: FOLLOWS.map(([followerId, followedId]) => ({ followerId, followedId })) });
  await db.provider.createMany({
    data: PROVIDERS.map((p) => ({ ...p, type: "tour_operator" as const, verified: true })),
  });

  const firstDeparture = nextFriday(todayVN());
  for (const [i, p] of PEAKS.entries()) {
    const place = await db.place.create({
      data: { slug: p.slug, name: p.name, kind: "peak", region: p.region, lat: p.lat, lng: p.lng, altitude: p.altitude },
    });
    const attributes: TourAttributes = {
      days: p.days,
      distanceKm: p.distanceKm,
      difficulty: p.difficulty,
      startAltitude: p.start,
      departFrom: "Hà Nội",
      itinerary: itinerary(p.days, p.region, p.start, p.altitude),
      included: INCLUDED,
      elevationProfile: elevationProfile(p.start, p.altitude, p.seed),
    };
    // Departures every two weeks; half the tours start one week later.
    const offset = (i % 2) * 7;
    await db.listing.create({
      data: {
        slug: p.slug,
        type: "tour",
        title: p.name,
        description: p.blurb,
        basePrice: p.price,
        attributes,
        providerId: PROVIDERS[p.provider].id,
        placeId: place.id,
        photos: { create: GALLERY[p.slug].map((k, order) => ({ ...photoData(k), order })) },
        inventory: {
          create: p.presold.map((sold, k) => ({
            date: addDays(firstDeparture, offset + k * 14),
            capacity: 12,
            booked: sold,
            price: p.price,
          })),
        },
      },
    });
  }

  for (const [i, post] of POSTS.entries()) {
    const peak = PEAKS.find((p) => p.slug === post.peak)!;
    const listing = await db.listing.findUniqueOrThrow({ where: { slug: post.peak }, include: { place: true } });
    const createdAt = addDays(new Date(), -post.daysAgo);
    await db.post.create({
      data: {
        text: post.text,
        createdAt,
        userId: post.user,
        listingId: listing.id,
        placeId: listing.placeId,
        photos: { create: [{ url: U(PHOTOS[post.photo].id), alt: PHOTOS[post.photo].alt, credit: `${PHOTOS[post.photo].by} / Unsplash` }] },
        track: {
          create: {
            distanceKm: post.km,
            elevationGain: post.gain,
            durationMin: post.min,
            startedAt: new Date(createdAt.getTime() - 30 * 3600_000),
            summitReached: true,
            line: sampleLine(peak.lat, peak.lng, peak.seed + i),
          },
        },
      },
    });
  }

  await seedDemoTrip(firstDeparture);
  await seedPrograms();

  await db.achievement.createMany({ data: ACHIEVEMENTS.map((a, order) => ({ ...a, order })) });
  for (const u of USERS) await evaluateAchievements(u.id);

  const counts = await Promise.all([
    db.listing.count(),
    db.inventory.count(),
    db.post.count(),
    db.achievement.count(),
    db.userAchievement.count({ where: { userId: "demo-user" } }),
  ]);
  console.log(
    `Seeded ${counts[0]} tours, ${counts[1]} departures, ${counts[2]} posts, ${counts[3]} achievements` +
      ` (demo user has ${counts[4]}).`,
  );
}

/**
 * One past Lảo Thẩn trip for the demo user: booked through Lối Mòn, deposit confirmed,
 * and a shared post with a track. Gives the profile page a verified achievement to show.
 */
async function seedDemoTrip(firstDeparture: Date) {
  const peak = PEAKS.find((p) => p.slug === "lao-than")!;
  const listing = await db.listing.findUniqueOrThrow({ where: { slug: peak.slug } });
  const date = addDays(firstDeparture, -28); // 3–4 weeks ago
  const inventory = await db.inventory.create({
    data: { listingId: listing.id, date, capacity: 12, booked: 10, price: peak.price },
  });
  const total = peak.price * 2;
  const booking = await db.booking.create({
    data: {
      code: "LM-MAUDMD",
      status: "confirmed",
      contactName: "Người dùng thử",
      contactPhone: "0900000000",
      total,
      deposit: depositFor(total),
      createdAt: addDays(date, -12),
      confirmedAt: addDays(date, -11),
      userId: "demo-user",
      items: { create: { inventoryId: inventory.id, quantity: 2, unitPrice: peak.price } },
    },
  });
  await db.post.create({
    data: {
      text: "Đi Lảo Thẩn cùng em gái. Đêm ở lán lạnh hơn dự đoán, nhớ mang thêm áo lông. Sáng lên đỉnh trời quang, nhìn rõ cả dãy Hoàng Liên Sơn.",
      createdAt: addDays(date, 3),
      userId: "demo-user",
      listingId: listing.id,
      placeId: listing.placeId,
      bookingId: booking.id,
      photos: { create: [{ ...photoData("summitGroup"), order: 0 }].map(({ creditUrl: _, ...p }) => p) },
      track: {
        create: {
          distanceKm: 16.1,
          elevationGain: 785,
          durationMin: 455,
          // 05:30 Vietnam time on day two
          startedAt: new Date(addDays(date, 1).getTime() - 90 * 60_000),
          summitReached: true,
          line: sampleLine(peak.lat, peak.lng, peak.seed + 99),
        },
      },
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
