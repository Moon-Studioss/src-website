// Self-check for order.ts and code.ts. Run: node src/lib/order.check.ts
import assert from "node:assert/strict";
import { codeTail, newCode } from "./code.ts";
import { cleanDelivery, cleanLines, deliveryFor, takeStock, toPaise } from "./order.ts";

const ok = { name: " Priya  R ", phone: "+91 98765-43210", email: "Me@X.com", pincode: "520010", street: "12-3, MG Road", landmark: "", city: "Vijayawada", state: "Andhra Pradesh" };
const good = cleanDelivery(ok);
assert.deepEqual(good.errors, {});
assert.deepEqual([good.data.name, good.data.phone, good.data.email], ["Priya R", "9876543210", "me@x.com"]);
assert.equal(cleanDelivery({ ...ok, phone: "09876543210" }).data.phone, "9876543210");
assert.deepEqual(cleanDelivery({ ...ok, phone: "9187654321" }).errors, {}); // a real number that starts with 91

for (const [k, v] of [["name", ""], ["name", "x".repeat(101)], ["phone", "12345"], ["phone", "1234567890"], ["phone", 9876543210], ["email", "nope"], ["pincode", "012345"], ["pincode", "5200"], ["street", "12"], ["city", ""], ["state", ""], ["landmark", "x".repeat(151)]] as const)
  assert.deepEqual(Object.keys(cleanDelivery({ ...ok, [k]: v }).errors), [k], `${k}=${v}`);
for (const junk of [null, undefined, "x", 5, []]) assert.equal(Object.keys(cleanDelivery(junk).errors).length, 7);

// Lines: only ids and whole quantities get through; a price from the browser is ignored
const id = "0b9f5a3e-1111-4222-8333-444455556666";
assert.deepEqual(cleanLines([{ id, qty: 2, price: 1 }, { id, qty: 1 }]), [{ id, qty: 3 }]);
assert.deepEqual(cleanLines([{ id, qty: 500 }]), [{ id, qty: 99 }]);
for (const bad of [null, "x", [null], [{ id: "1", qty: 1 }], [{ id, qty: 0 }], [{ id, qty: -1 }], [{ id, qty: 1.5 }], [{ id, qty: "2" }]]) assert.deepEqual(cleanLines(bad), []);

// Tracking codes: one shape per kind, and every way of typing one finds it
for (const kind of ["PRJ", "ORD"] as const) {
  assert.match(newCode(kind), new RegExp(`^SRC-${kind}-[A-HJ-NP-Z2-9]{6}$`));
  assert.equal(new Set(Array.from({ length: 2000 }, () => newCode(kind))).size, 2000);
}
for (const [typed, tail] of [["SRC-ORD-7K2M9P", "ORD-7K2M9P"], [" src ord 7k2m9p ", "ORD-7K2M9P"], ["ord7k2m9p", "ORD-7K2M9P"], ["PRJ-7K2M9P", "PRJ-7K2M9P"], ["SRC-7K2M", "7K2M"], ["7k2m", "7K2M"], ["SRC-SRCA", "SRCA"], ["SRCA", "SRCA"], ["SRC-ORDA", "ORDA"], ["ORD", "ORD"], ["SRC-", "SRC"], ["", ""]])
  assert.equal(codeTail(typed), tail, typed);
// Delivery rule: phone, fixed, free from an amount (that exact amount is already free)
for (const [deliveryFee, freeDeliveryFrom, total, cost] of [[null, null, 50000, null], [null, 99900, 100000, null], [6000, null, 9999900, 6000], [0, null, 100, 0], [6000, 99900, 99899, 6000], [6000, 99900, 99900, 0], [6000, 99900, 100000, 0]] as const)
  assert.equal(deliveryFor({ deliveryFee, freeDeliveryFrom }, total), cost, `${deliveryFee}/${freeDeliveryFrom}/${total}`);

// Delivery cost: rupees to paise. Empty is not free, only a typed 0 is
for (const [typed, paise] of [["60", 6000], ["60.5", 6050], ["19.99", 1999], [" ₹1,200 ", 120000], ["0", 0], ["", undefined], ["-5", undefined], ["6o", undefined], ["1.234", undefined], ["100000", undefined], [60, undefined], [null, undefined]] as const)
  assert.equal(toPaise(typed), paise, String(typed));

// Stock: 10 and one bought leaves 9; never below zero; uncounted stays uncounted
assert.deepEqual(takeStock(10, 1), { left: 9, taken: 1, short: 0 });
assert.deepEqual(takeStock(1, 1), { left: 0, taken: 1, short: 0 });
assert.deepEqual(takeStock(1, 3), { left: 0, taken: 1, short: 2 });
assert.deepEqual(takeStock(0, 2), { left: 0, taken: 0, short: 2 });
assert.deepEqual(takeStock(null, 2), { left: null, taken: 0, short: 0 });
console.log("order.check: ok");
