// Integration tests wipe the database they run against, so they only ever use
// TEST_DATABASE_URL, and only when its database name ends in "_test".

export function testDatabaseUrl(): string | null {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return null;
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) {
    throw new Error(`TEST_DATABASE_URL must point at a database whose name ends in "_test" (got "${name}"). Its tables are wiped.`);
  }
  return url;
}

/** Point every connection variable the app and Prisma read at the test database. */
export function useTestDatabase(url: string, env: NodeJS.ProcessEnv = process.env) {
  env.DATABASE_URL = url;
  env.DATABASE_URL_POOLED = url; // src/lib/db.ts prefers this one
  env.DATABASE_URL_UNPOOLED = url; // prisma.config.ts prefers this one
}
