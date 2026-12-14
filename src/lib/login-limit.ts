import "server-only";
import { eq, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { loginAttempts } from "@/lib/db/schema";

export const MAX_TRIES = 5;
export const WAIT_MINUTES = 15;

// Counts in the database, because on Vercel every request can land on a different server.
// ponytail: per address, so a botnet gets 5 tries per machine. Add a captcha if that ever shows up.
const old = sql`${loginAttempts.since} < now() - make_interval(mins => ${WAIT_MINUTES})`;

/** Counts this try first and only then answers, so many tries sent at once cannot slip through together. */
export async function tooManyTries(who: string) {
  try {
    const [row] = await db.insert(loginAttempts).values({ who }).onConflictDoUpdate({
      target: loginAttempts.who,
      set: { tries: sql`case when ${old} then 1 else ${loginAttempts.tries} + 1 end`, since: sql`case when ${old} then now() else ${loginAttempts.since} end` },
    }).returning({ tries: loginAttempts.tries });
    return row.tries > MAX_TRIES;
  } catch (e) {
    // Table not created yet (docs/live-db-before-deploy.sql): the owner must still be able to log in
    if ((e as { cause?: { code?: string } }).cause?.code !== "42P01") throw e;
    console.error("login_attempts table is missing: wrong logins are NOT being limited. Run docs/live-db-before-deploy.sql");
    return false;
  }
}

/** After a correct login: forget this visitor's tries, and everyone's from before yesterday. */
export async function clearTries(who: string) {
  await db.delete(loginAttempts).where(eq(loginAttempts.who, who)).catch(() => {});
  await db.delete(loginAttempts).where(lt(loginAttempts.since, sql`now() - interval '1 day'`)).catch(() => {});
}
