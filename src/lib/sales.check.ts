// Self-check for sales.ts. Run: node src/lib/sales.check.ts
import assert from "node:assert/strict";
import { monthOf, monthRange, moveMonth, readMonth, salesOf, toCsv } from "./sales.ts";

// Months are India's: 31 Dec 18:30 UTC is already January
assert.equal(monthOf(new Date("2026-12-31T18:29:59Z")), "2026-12");
assert.equal(monthOf(new Date("2026-12-31T18:30:00Z")), "2027-01");
assert.deepEqual(monthRange("2026-12").map((d) => d.toISOString()), ["2026-11-30T18:30:00.000Z", "2026-12-31T18:30:00.000Z"]);
assert.deepEqual([moveMonth("2026-12", 1), moveMonth("2026-01", -1)], ["2027-01", "2025-12"]);
const now = new Date("2026-12-27T10:00:00Z");
for (const [v, m] of [["2026-11", "2026-11"], ["2027-01", "2026-12"], ["2026-13", "2026-12"], ["x", "2026-12"], [undefined, "2026-12"], [["2026-11"], "2026-12"]] as const) assert.equal(readMonth(v, now), m);

const i = (id: string, qty: number, price: number) => ({ id, name: id, sku: null, price, qty });
assert.deepEqual(salesOf([{ items: [i("a", 1, 100), i("b", 2, 50)], itemsTotal: 200, deliveryCost: 60 }, { items: [i("b", 3, 40)], itemsTotal: 120, deliveryCost: null }]),
  { orders: 2, items: 320, delivery: 60, total: 380, parts: [{ name: "b", qty: 5, total: 220 }, { name: "a", qty: 1, total: 100 }] });
assert.equal(salesOf([]).total, 0);

assert.equal(toCsv([["Name", "Total"], ['A "B", C', 12.5]]), '\uFEFF"Name","Total"\r\n"A ""B"", C",12.5');
for (const bad of ["=1+1", "+91", "-x", "@a", " =x"]) assert.equal(toCsv([[bad]]), `\uFEFF"'${bad}"`);
console.log("sales.check: ok");
