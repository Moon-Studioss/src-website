// Store sales of one month (no DB, no React). Check: node src/lib/sales.check.ts
import type { OrderItem } from "./order.ts";

/** "2026-12" of a moment, in India */
export const monthOf = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 7);

/** The month in the address, or this month when it is missing, broken or in the future */
export function readMonth(v: unknown, now = new Date()) {
  return typeof v === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(v) && v <= monthOf(now) ? v : monthOf(now);
}
export function moveMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
/** First moment of the month and of the next one, in India */
export const monthRange = (month: string) => [month, moveMonth(month, 1)].map((m) => new Date(`${m}-01T00:00:00+05:30`)) as [Date, Date];

type Sold = { items: OrderItem[]; itemsTotal: number; deliveryCost: number | null };
export function salesOf(orders: Sold[]) {
  const by = new Map<string, { name: string; qty: number; total: number }>();
  for (const i of orders.flatMap((o) => o.items)) {
    const row = by.get(i.id) ?? { name: i.name, qty: 0, total: 0 };
    by.set(i.id, { name: row.name, qty: row.qty + i.qty, total: row.total + i.price * i.qty });
  }
  const items = orders.reduce((s, o) => s + o.itemsTotal, 0), delivery = orders.reduce((s, o) => s + (o.deliveryCost ?? 0), 0);
  return { orders: orders.length, items, delivery, total: items + delivery, parts: [...by.values()].sort((a, b) => b.qty - a.qty || b.total - a.total) };
}

/** Rows as a file Excel opens. Text a customer typed must never run as a formula, so those cells start with a quote. */
export function toCsv(rows: (string | number)[][]) {
  const cell = (v: string | number) => (typeof v === "number" ? String(v) : `"${(/^[\s]*[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`);
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
