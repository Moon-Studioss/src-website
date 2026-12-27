import "server-only";
import { and, asc, gte, lt, ne } from "drizzle-orm";
import { db, withRetry } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { monthRange } from "@/lib/sales";

/** Orders whose money came in during this month. A cancelled one is refunded, so it is no sale. */
export function soldIn(month: string) {
  const [from, to] = monthRange(month);
  return withRetry(() => db.select().from(orders).where(and(gte(orders.paidAt, from), lt(orders.paidAt, to), ne(orders.status, "cancelled"))).orderBy(asc(orders.paidAt)));
}
