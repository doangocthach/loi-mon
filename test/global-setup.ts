import { execFileSync } from "node:child_process";
import { testDatabaseUrl, useTestDatabase } from "./test-db";

/** Brings the test database schema up to date once per run (non-destructive). */
export default function setup() {
  const url = testDatabaseUrl();
  if (!url) {
    console.warn("TEST_DATABASE_URL is not set: integration tests will be skipped.");
    return;
  }
  const env = { ...process.env };
  useTestDatabase(url, env);
  execFileSync("npx", ["prisma", "migrate", "deploy"], { env, stdio: "pipe" });
}
