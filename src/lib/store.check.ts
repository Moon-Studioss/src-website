// Self-check for the store helpers. Run: node src/lib/store.check.ts
import assert from "node:assert/strict";
import type { Product } from "./db/schema.ts";
import { filterSort, isDocLink, noFilters, parseSpecs, percentOff, pickTileImages, popularProducts, priceStops, reconcileCart, searchProducts, sectionOf, slugify, stockText, uniqueSlug, whatsappLink } from "./store.ts";

const P = (o: Partial<Product>): Product => ({
  id: "x", name: "Item", description: null, price: 10000, category: null, images: [], inStock: true, stock: null, featured: false,
  slug: null, sku: null, brand: null, mrp: null, highlights: [], specs: [], docUrl: null, orderCount: 0, createdAt: new Date("2026-01-01"), updatedAt: new Date("2026-01-01"), ...o,
});

// Document links: only https Google Drive / Docs, or empty
assert.ok(isDocLink(""));
assert.ok(isDocLink("https://drive.google.com/file/d/abc/view?usp=sharing"));
assert.ok(isDocLink("https://docs.google.com/document/d/abc/edit"));
assert.ok(!isDocLink("javascript:alert(1)"));
assert.ok(!isDocLink("http://drive.google.com/file/d/abc"));
assert.ok(!isDocLink("https://drive.google.com.evil.com/x"));
assert.ok(!isDocLink("https://example.com/file.pdf"));

// Slugs: readable, and clashes get a number
assert.equal(slugify("Motors & Actuators"), "motors-actuators");
assert.equal(slugify("16x2 LCD Display (Blue/Green)"), "16x2-lcd-display-blue-green");
assert.equal(slugify("!!!"), "item");
assert.equal(uniqueSlug("Servo", new Set(["servo", "servo-2"])), "servo-3");

// Specs text: lines without "Label: Value" are skipped; value may contain colons
assert.deepEqual(parseSpecs("Voltage: 5V\nbad line\nTime: 10:30\n: x"), [{ label: "Voltage", value: "5V" }, { label: "Time", value: "10:30" }]);

// Discount only with a real MRP above the price
assert.equal(percentOff(7500, 10000), 25);
assert.equal(percentOff(10000, 10000), 0);
assert.equal(percentOff(10000, null), 0);

// Filter + sort (price filter is in rupees, prices are paise)
const a = P({ id: "a", name: "Alpha", price: 5000, brand: "Arduino", featured: true });
const b = P({ id: "b", name: "Beta", price: 20000, brand: "Generic", inStock: false });
const c = P({ id: "c", name: "Gamma", price: 30000, brand: "Arduino", createdAt: new Date("2026-06-01") });
const all = [c, b, a];
assert.deepEqual(filterSort(all, noFilters).map((p) => p.id), ["a", "c", "b"]); // featured, in stock, then out of stock
assert.deepEqual(filterSort(all, { ...noFilters, inStockOnly: true }).map((p) => p.id), ["a", "c"]);
assert.deepEqual(filterSort(all, { ...noFilters, min: 40, max: 250, sort: "price-desc" }).map((p) => p.id), ["b", "a"]);
assert.deepEqual(filterSort(all, { ...noFilters, min: 100 }).map((p) => p.id), ["c", "b"]); // a is ₹50
assert.deepEqual(filterSort(all, { ...noFilters, brands: ["Arduino"], sort: "newest" }).map((p) => p.id), ["c", "a"]);
{ // Categories: any of the ticked ones, combined with the other filters; uncategorized never matches
  const items = [P({ id: "s", category: "Sensors", price: 5000 }), P({ id: "m", category: "Modules", price: 9000 }), P({ id: "d", category: "Displays" }), P({ id: "n" })];
  const ids = (o: object) => filterSort(items, { ...noFilters, sort: "price-asc", ...o }).map((p) => p.id);
  assert.deepEqual(ids({ categories: ["Sensors", "Modules"] }), ["s", "m"]);
  assert.deepEqual(ids({ categories: ["Sensors", "Modules"], min: 60 }), ["m"]);
}

// Price slider stops: round figures, the top is the highest price rounded up
{
  const stops = (...rupees: number[]) => priceStops(rupees.map((r) => ({ price: r * 100 })));
  assert.deepEqual(stops(60, 250, 8500), [0, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 8500]);
  assert.equal(stops(60, 8549).at(-1), 9000);
  assert.equal(stops(60, 1000).at(-1), 1000);
  assert.deepEqual(stops(85, 132.5), [0, 100, 150]);
  assert.deepEqual([stops(), stops(300), stops(300, 300)], [[], [], []]);
}

// Popular: all featured (sold-out last), then often-ordered in-stock ones by order count, nobody twice
assert.deepEqual(popularProducts([
  P({ id: "few", orderCount: 2 }), P({ id: "some", orderCount: 3 }), P({ id: "most", orderCount: 9 }), P({ id: "gone", orderCount: 9, inStock: false }),
  P({ id: "fOut", featured: true, inStock: false }), P({ id: "f", featured: true, orderCount: 20 }),
]).map((p) => p.id), ["f", "fOut", "most", "some"]);

// Search needs every word, across name / brand / sku
assert.deepEqual(searchProducts([P({ name: "ESP32 Board", brand: "Espressif" }), a], "esp32 espressif").length, 1);
assert.equal(searchProducts(all, "  ").length, 3);
// Part of a word is enough, in any case. Name matches come before products that only mention it
assert.deepEqual(searchProducts([
  P({ id: "mention", name: "Fan", description: "For Raspberry Pi" }), P({ id: "inside", name: "XRasp Hat" }), P({ id: "name", name: "Case for Raspberry Pi" }), P({ id: "no", name: "Relay" }),
], "Rasp").map((p) => p.id), ["name", "inside", "mention"]);

// Cart: always current price, drops removed and out-of-stock lines, clamps the quantity
const lines = reconcileCart([{ id: "a", qty: 2 }, { id: "b", qty: 1 }, { id: "gone", qty: 1 }, { id: "c", qty: 500 }], all);
assert.deepEqual(lines.map((l) => [l.product.id, l.qty]), [["a", 2], ["c", 99]]);

assert.deepEqual(reconcileCart([{ id: "few", qty: 5 }], [P({ id: "few", stock: 2 })]).map((l) => l.qty), [2]); // not more than we have
assert.deepEqual([stockText(P({ stock: 2 })), stockText(P({ stock: 6 })), stockText(P({})), stockText(P({ stock: 0, inStock: false }))], ["Only 2 left", "In stock", "In stock", "Out of stock"]);

// Message
assert.ok(whatsappLink("919876543210", "Hi & bye").endsWith("919876543210?text=Hi%20%26%20bye"));

// Category tile photo: random, but only ever from that category's own products
const cats = [{ id: "c1", name: "Sensors" }, { id: "c2", name: "Modules" }, { id: "c3", name: "Empty" }, { id: "c4", name: "NoPhotos" }];
const shop = [
  P({ id: "1", category: "Sensors", images: ["s1.jpg", "s1b.jpg"] }), P({ id: "2", category: "Sensors", images: ["s2.jpg"] }),
  P({ id: "3", category: "Modules", images: ["m1.jpg"] }), P({ id: "4", category: "NoPhotos", images: [] }), P({ id: "5", category: "NoPhotos", images: null }),
];
assert.deepEqual(pickTileImages(cats, shop, () => 0), { c1: "s1.jpg", c2: "m1.jpg" }); // main photo only; Empty and NoPhotos are left out
assert.equal(pickTileImages(cats, shop, () => 0.99).c1, "s2.jpg");
for (let i = 0; i < 200; i++) { // never a photo from another category, and every photo gets picked eventually
  const t = pickTileImages(cats, shop);
  assert.ok(["s1.jpg", "s2.jpg"].includes(t.c1) && t.c2 === "m1.jpg");
}
assert.equal(new Set(Array.from({ length: 200 }, () => pickTileImages(cats, shop).c1)).size, 2);

// Sections: a product follows its category; no category, or an unknown one, is Components
const secCats = [{ name: "3D-Print", section: "3d" }, { name: "Sensors", section: "parts" }];
assert.equal(sectionOf({ category: "3D-Print" }, secCats), "3d");
assert.equal(sectionOf({ category: "Sensors" }, secCats), "parts");
assert.equal(sectionOf({ category: null }, secCats), "parts");
assert.equal(sectionOf({ category: "Deleted" }, secCats), "parts");

console.log("store.check: ok");
