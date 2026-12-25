import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, withRetry } from "@/lib/db";
import { orders, products } from "@/lib/db/schema";
import { OrdersClient } from "./OrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdmin();
  const [list, stock] = await Promise.all([
    // ponytail: newest 500 in one go. Add pages when the shop gets there.
    withRetry(() => db.select().from(orders).orderBy(desc(orders.createdAt)).limit(500)),
    withRetry(() => db.select({ id: products.id, stock: products.stock }).from(products)),
  ]);
  return <OrdersClient orders={list} stock={Object.fromEntries(stock.map((p) => [p.id, p.stock]))} />;
}
