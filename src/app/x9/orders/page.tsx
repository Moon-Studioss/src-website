import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, withRetry } from "@/lib/db";
import { orders, products } from "@/lib/db/schema";
import { OrdersClient } from "./OrdersClient";

export const dynamic = "force-dynamic";

// ?tab= and ?find= come from the links on the Today page
export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[]; find?: string | string[] }> }) {
  await requireAdmin();
  const { tab, find } = await searchParams;
  const [list, stock] = await Promise.all([
    // ponytail: newest 500 in one go. Add pages when the shop gets there.
    withRetry(() => db.select().from(orders).orderBy(desc(orders.createdAt)).limit(500)),
    withRetry(() => db.select({ id: products.id, stock: products.stock }).from(products)),
  ]);
  return <OrdersClient key={`${tab} ${find}`} startTab={String(tab ?? "all")} startFind={String(find ?? "")} orders={list} stock={Object.fromEntries(stock.map((p) => [p.id, p.stock]))} />;
}
