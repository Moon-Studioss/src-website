import "server-only";
import { and, eq, inArray, lt, or, sql } from "drizzle-orm";
import { UTApi } from "uploadthing/server";
import { db } from "@/lib/db";
import { attachments, requests } from "@/lib/db/schema";

/** Deletes old requests and their files. Runs when Admin > To Build opens, before the list is read.
 *  An accepted or in-progress project is real work, often late, and is never deleted by itself. */
export async function deleteOldRequests({ autoDeleteTimer, overdueDeleteTimer }: { autoDeleteTimer: number; overdueDeleteTimer: number }) {
  const old = or(
    and(eq(requests.status, "rejected"), lt(requests.rejectedAt, new Date(Date.now() - autoDeleteTimer * 60_000))),
    // Whole days in India, wherever the server is: with 7 days, "7 days overdue" stays and "8 days overdue" goes
    and(inArray(requests.status, ["new", "reviewing"]), sql`${requests.deadline} < (now() at time zone 'Asia/Kolkata')::date - ${overdueDeleteTimer}::int`),
  );
  const files = await db.select({ request: requests.id, key: attachments.storageKey }).from(requests).leftJoin(attachments, eq(attachments.requestId, requests.id)).where(old);
  if (!files.length) return;

  // `old` again: one that was accepted a moment ago stays, with its files
  const gone = await db.delete(requests).where(and(inArray(requests.id, files.map((f) => f.request)), old)).returning({ id: requests.id });
  const keys = files.filter((f) => f.key && gone.some((g) => g.id === f.request)).map((f) => f.key!);
  if (keys.length) await new UTApi().deleteFiles(keys);
}
