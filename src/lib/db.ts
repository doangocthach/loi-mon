import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  // Pooled connection for app traffic on Prisma Postgres; direct URL locally
  const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// In dev the client is kept on globalThis so hot reloads don't open a new pool each time.
// After `prisma generate` the client is a new class; an instance of the old one would reject
// new fields ("Unknown field ..."), so it is only reused while it is still the current class.
const cached = globalForPrisma.prisma;
export const db = cached instanceof PrismaClient ? cached : createClient();
if (cached && cached !== db) void cached.$disconnect().catch(() => {});
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
