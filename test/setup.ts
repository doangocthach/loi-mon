import { testDatabaseUrl, useTestDatabase } from "./test-db";

// Runs in every test worker before any test file imports src/lib/db.ts. Without a test
// database the variables are cleared, so nothing can reach a real database by accident.
const url = testDatabaseUrl();
if (url) useTestDatabase(url);
else {
  delete process.env.DATABASE_URL;
  delete process.env.DATABASE_URL_POOLED;
  delete process.env.DATABASE_URL_UNPOOLED;
}
