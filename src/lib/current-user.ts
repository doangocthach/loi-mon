import { db } from "./db";

export const DEMO_USER_ID = "demo-user";

/**
 * v1 has no login: everything runs as one seeded demo user.
 * When auth is added, replace the body with a session lookup. Callers stay the same.
 */
export async function getCurrentUser() {
  const user = await db.user.findUnique({ where: { id: DEMO_USER_ID } });
  if (!user) throw new Error("Demo user missing. Run `npm run db:seed`.");
  return user;
}
