import "server-only";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders, products } from "@/lib/db/schema";
import { takeStock } from "@/lib/order";

// The only place an order's status changes. Not a "use server" file on purpose: a visitor must never be able to call these.
// Each one locks the order row first, so two clicks (or a click and the gateway) at the same moment count once.

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Done = { error?: string };
const locked = async (tx: Tx, id: string) => (await tx.select().from(orders).where(eq(orders.id, id)).for("update"))[0];

type Order = typeof orders.$inferSelect;
const GONE = "This order has already moved on. Refresh the page.";
const CHANGED = "The customer just changed this order. Refresh the page and check the amount.";

/** Takes an order's items off the stock. When we have fewer than were ordered, stock stops at 0 and the item remembers
 *  what is missing (`short`) for Admin to show. */
async function take(tx: Tx, order: Order) {
  // Always in the same order, so two orders for the same parts wait for each other instead of blocking each other
  const rows = await tx.select({ id: products.id, stock: products.stock }).from(products)
    .where(inArray(products.id, order.items.map((i) => i.id))).orderBy(asc(products.id)).for("update");
  const items = order.items.map((i) => ({ ...i, taken: 0, short: 0 }));
  for (const p of rows) {
    const item = items.find((i) => i.id === p.id)!;
    const { left, taken, short } = takeStock(p.stock, item.qty);
    Object.assign(item, { taken, short });
    await tx.update(products).set({ stock: left, ...(left === 0 ? { inStock: false } : {}) }).where(eq(products.id, p.id));
  }
  return items;
}

/** Puts back exactly what the order took */
async function putBack(tx: Tx, order: Order) {
  for (const i of [...order.items].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (!i.taken) continue;
    await tx.update(products).set({
      stock: sql`${products.stock} + ${i.taken}::int`, // stays empty when the product is not counted any more
      // Sold out by this order: it can sell again. Switched off by hand: it stays off.
      inStock: sql`${products.inStock} or coalesce(${products.stock}, 1) = 0`,
    }).where(eq(products.id, i.id));
  }
}

/** "Popular right now" counts only orders whose money really came */
async function countSale(tx: Tx, order: Order, by: 1 | -1) {
  for (const id of order.items.map((i) => i.id).sort())
    await tx.update(products).set({ orderCount: sql`greatest(0, ${products.orderCount} + ${by}::int)` }).where(eq(products.id, id));
}

/** Online: the payment is confirmed, so the order is paid AND its items come off the stock, both or neither.
 *  Called by Admin today. The gateway calls it too, once its signature is verified, with the amount it really received.
 *  `itemsTotal`: what the payer or the owner saw, so an order edited in the meantime is not marked paid by mistake. */
export async function payOrder(id: string, paymentId: string, itemsTotal: number): Promise<Done> {
  try {
    return await db.transaction(async (tx) => {
      const order = await locked(tx, id);
      if (order?.status !== "pending_payment") return { error: "This order is not waiting for payment any more. Refresh the page." };
      if (order.itemsTotal !== itemsTotal) return { error: CHANGED };
      const [used] = await tx.select({ code: orders.code }).from(orders).where(eq(orders.paymentId, paymentId)).limit(1);
      if (used) return { error: `This payment ID was already used for ${used.code}.` };
      const items = await take(tx, order);
      await countSale(tx, order, 1);
      await tx.update(orders).set({ status: "packing", paymentId, paidAt: new Date(), items, updatedAt: new Date() }).where(eq(orders.id, id));
      return {};
    });
  } catch (e) {
    if ((e as { cause?: { code?: string } }).cause?.code === "23505") return { error: "This payment ID was already used for another order." };
    throw e;
  }
}

/** Cash on delivery, 1: the customer places it. No stock moves yet: anyone can fill in the form, so the owner confirms first. */
export async function placeCod(id: string, itemsTotal: number): Promise<Done> {
  return db.transaction(async (tx) => {
    const order = await locked(tx, id);
    if (order?.status === "cod_new") return {}; // the same click twice, or a lost reply
    if (order?.status !== "pending_payment") return { error: "This order can't be changed any more. Close this window and check out again." };
    if (order.itemsTotal !== itemsTotal) return { error: "This order was changed in another tab. Close this window and check out again." };
    const now = await tx.select({ id: products.id, stock: products.stock, inStock: products.inStock }).from(products).where(inArray(products.id, order.items.map((i) => i.id)));
    const gone = order.items.find((i) => { const p = now.find((x) => x.id === i.id); return !p?.inStock || (p.stock !== null && p.stock < i.qty); });
    if (gone) return { error: `We don't have enough of ${gone.name} any more. Press Edit, then continue, to update your order.` };
    await tx.update(orders).set({ status: "cod_new", paymentMethod: "cod", updatedAt: new Date() }).where(eq(orders.id, id));
    return {};
  });
}

/** Cash on delivery, 2: the owner confirms it on the phone, with the delivery cost they agreed on.
 *  The parts leave the shelf now, before the cash comes, so stock goes down here. */
export async function confirmCod(id: string, deliveryCost: number): Promise<Done> {
  return db.transaction(async (tx) => {
    const order = await locked(tx, id);
    if (order?.status !== "cod_new") return { error: GONE };
    await tx.update(orders).set({ status: "packing", deliveryCost, items: await take(tx, order), updatedAt: new Date() }).where(eq(orders.id, id));
    return {};
  });
}

/** The delivery cost of an order that is not sent yet: a paid online order, or a correction. */
export async function setDelivery(id: string, deliveryCost: number): Promise<Done> {
  return db.transaction(async (tx) => {
    const order = await locked(tx, id);
    if (order?.status !== "packing") return { error: GONE };
    await tx.update(orders).set({ deliveryCost, updatedAt: new Date() }).where(eq(orders.id, id));
    return {};
  });
}

/** Cancel, also for a parcel that came back. What was taken goes back to stock. Money is not sent back from here:
 *  a paid order waits as "Refund pending" until markRefunded. When a gateway is connected, its refund call belongs there. */
export async function cancelOrder(id: string): Promise<Done> {
  return db.transaction(async (tx) => {
    const order = await locked(tx, id);
    if (!order || !["pending_payment", "cod_new", "packing", "shipped"].includes(order.status)) return { error: "This order can't be cancelled any more. Refresh the page." };
    await putBack(tx, order);
    if (order.paidAt) await countSale(tx, order, -1);
    await tx.update(orders).set({ status: "cancelled", updatedAt: new Date() }).where(eq(orders.id, id));
    return {};
  });
}

export async function markRefunded(id: string): Promise<Done> {
  return db.transaction(async (tx) => {
    const order = await locked(tx, id);
    if (order?.status !== "cancelled" || !order.paidAt || order.refundedAt) return { error: GONE };
    await tx.update(orders).set({ refundedAt: new Date(), updatedAt: new Date() }).where(eq(orders.id, id));
    return {};
  });
}

// Moves that don't touch stock. The ones going back are for a wrong click.
const MOVES: Record<string, string[]> = { packing: ["shipped"], shipped: ["delivered", "packing"], delivered: ["shipped"] };

export async function moveOrder(id: string, to: string, parcel?: { courier: string; trackingNo: string }): Promise<Done> {
  return db.transaction(async (tx) => {
    const order = await locked(tx, id);
    if (!order || !MOVES[order.status]?.includes(to)) return { error: GONE };
    // The courier has to know how much cash to collect
    if (to === "shipped" && order.status === "packing" && order.paymentMethod === "cod" && order.deliveryCost === null) return { error: "Save the delivery cost first, so you know how much cash to collect." };
    // Cash on delivery is paid at the door, so "delivered" is also "cash received"
    const cash = order.paymentMethod === "cod" && (to === "delivered" ? 1 : order.status === "delivered" ? -1 : 0);
    if (cash) await countSale(tx, order, cash);
    await tx.update(orders).set({
      status: to, updatedAt: new Date(),
      ...(cash ? { paidAt: cash === 1 ? new Date() : null } : {}),
      ...(parcel ? { courier: parcel.courier || null, trackingNo: parcel.trackingNo || null } : {}),
    }).where(eq(orders.id, id));
    return {};
  });
}
