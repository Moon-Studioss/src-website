// Pure store helpers (no DB, no React) so they can be self-checked: node src/lib/store.check.ts
import type { Product, ProductCategory } from "./db/schema.ts";

export const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

// ─── Slugs ───────────────────────────────────────────────────────
export function slugify(name: string): string {
  return name.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";
}

/** slugify + "-2", "-3"… until it is not in `taken`. */
export function uniqueSlug(name: string, taken: Set<string>): string {
  const base = slugify(name);
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

// ─── Admin text <-> specs ("Label: Value" per line) ──────────────
export type Spec = { label: string; value: string };

export function parseSpecs(text: string): Spec[] {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).flatMap((l) => {
    const i = l.indexOf(":");
    return i > 0 && l.slice(i + 1).trim() ? [{ label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() }] : [];
  });
}
export const specsToText = (specs: Spec[] | null) => (specs ?? []).map((s) => `${s.label}: ${s.value}`).join("\n");
export const parseLines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

/** Product document link: empty, or an https Google Drive / Docs link. Anything else (e.g. javascript:) is refused. */
export const isDocLink = (url: string) => url === "" || /^https:\/\/(drive|docs)\.google\.com\//.test(url);

// ─── Price ───────────────────────────────────────────────────────
/** % off, only when the owner entered a real MRP above the price. */
export function percentOff(price: number, mrp: number | null): number {
  return mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
}

// ─── Filter + sort (shop front, category page and search results) ─
export type Sort = "featured" | "newest" | "price-asc" | "price-desc" | "name";
export type Filters = { inStockOnly: boolean; min: number | null; max: number | null; categories: string[]; brands: string[]; sort: Sort };
export const noFilters: Filters = { inStockOnly: false, min: null, max: null, categories: [], brands: [], sort: "featured" };

const byName = (a: Product, b: Product) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

export function filterSort(items: Product[], f: Filters): Product[] {
  const min = f.min == null ? null : f.min * 100; // inputs are rupees, prices are paise
  const max = f.max == null ? null : f.max * 100;
  const out = items.filter((p) =>
    (!f.inStockOnly || p.inStock) &&
    (min == null || p.price >= min) &&
    (max == null || p.price <= max) &&
    (f.categories.length === 0 || (p.category != null && f.categories.includes(p.category))) &&
    (f.brands.length === 0 || (p.brand != null && f.brands.includes(p.brand)))
  );
  const cmp: Record<Sort, (a: Product, b: Product) => number> = {
    // featured first, then in stock, then A-Z (the order the store always used)
    featured: (a, b) => Number(b.featured) - Number(a.featured) || Number(b.inStock) - Number(a.inStock) || byName(a, b),
    newest: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    name: byName,
  };
  return out.sort(cmp[f.sort]);
}

/** Round prices (₹) for the price slider: 0, then 1 / 1.5 / 2 / 3 / 4 / 5 / 7.5 steps, up to the highest price rounded up.
 *  Even gaps in rupees would squash all the cheap parts into one corner. Nothing to slide when every price is the same. */
export function priceStops(items: Pick<Product, "price">[]): number[] {
  const prices = items.map((p) => p.price / 100);
  const low = Math.min(...prices), high = Math.max(...prices);
  if (!(low < high)) return [];
  const half = Math.max(1, 10 ** Math.floor(Math.log10(high)) / 2); // 8,549 rounds up to 9,000 and 132 to 150
  const top = Math.ceil(high / half) * half;
  const stops = [0];
  for (let d = 10; d < top; d *= 10)
    for (const m of [1, 1.5, 2, 3, 4, 5, 7.5]) if (d * m > low && d * m < top) stops.push(d * m);
  return [...stops, top];
}

/** "Popular right now": everything the owner featured, then in-stock products students order often, most ordered first.
 *  ponytail: lifetime counts, so an old hit stays popular; keep dated orders in their own table if that starts to show. */
export const OFTEN_ORDERED = 3; // orders before a product counts as popular on its own
export function popularProducts(items: Product[]): Product[] {
  const often = items
    .filter((p) => !p.featured && p.inStock && p.orderCount >= OFTEN_ORDERED)
    .sort((a, b) => b.orderCount - a.orderCount || byName(a, b))
    .slice(0, 8);
  return [...filterSort(items.filter((p) => p.featured), noFilters), ...often];
}

/** Products with every typed word somewhere in them. First the ones whose name has a word starting with it, then the rest of the
 *  names, then those that only mention it (description, brand, code, category). */
export function searchProducts(items: Product[], q: string): Product[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  const rank = (p: Product) => {
    const name = p.name.toLowerCase(), parts = name.split(/[^a-z0-9.]+/);
    return words.every((w) => parts.some((x) => x.startsWith(w))) ? 0 : words.every((w) => name.includes(w)) ? 1 : 2;
  };
  return items.filter((p) => {
    const hay = [p.name, p.description, p.brand, p.sku, p.category].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  }).sort((a, b) => rank(a) - rank(b));
}

// ─── Sections ────────────────────────────────────────────────────
/** The store has two tabs: Components and 3D Print. A product takes its category's section;
 *  uncategorized products (or ones whose category was deleted) count as Components. */
export type Section = "parts" | "3d";
export const sectionOf = (p: Pick<Product, "category">, categories: Pick<ProductCategory, "name" | "section">[]): Section =>
  categories.find((c) => c.name === p.category)?.section === "3d" ? "3d" : "parts";

// ─── Category tiles ──────────────────────────────────────────────
/** Cut-out artwork (public/categories) for the shop-front tiles, keyed by category slug.
 *  A category without art falls back to a product photo, then a letter. */
export const CATEGORY_ART: Record<string, string> = {
  microcontrollers: "/categories/microcontrollers.webp",
  sensors: "/categories/sensors.webp",
  accessories: "/categories/accessories.webp",
  modules: "/categories/modules.webp",
  displays: "/categories/displays.webp",
  "motors-actuators": "/categories/motors-actuators.webp",
  "3d-print": "/categories/3d-print.webp",
};

/** One random product photo per category, taken only from that category's own products.
 *  Categories whose products have no photo are left out. `rand` is injectable for the check. */
export function pickTileImages(categories: { id: string; name: string }[], items: Product[], rand: () => number = Math.random): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of categories) {
    const photos = items.filter((p) => p.category === c.name).map((p) => (p.images as string[] | null)?.[0]).filter((u): u is string => !!u);
    if (photos.length) out[c.id] = photos[Math.floor(rand() * photos.length)];
  }
  return out;
}

// ─── Cart ────────────────────────────────────────────────────────
export type SavedLine = { id: string; qty: number };
export type CartLine = { product: Product; qty: number };

/** The most of a product one order can hold */
export const maxQty = (p: Pick<Product, "stock">) => Math.min(99, p.stock ?? 99);
/** This many or fewer left counts as low, for customers ("Only 5 left") and in the admin */
export const LOW_STOCK = 5;
export const stockText = (p: Pick<Product, "stock" | "inStock">) => (!p.inStock ? "Out of stock" : p.stock !== null && p.stock <= LOW_STOCK ? `Only ${p.stock} left` : "In stock");

/** Saved ids -> lines with the CURRENT product (price, stock). Removed / out-of-stock items drop out. */
export function reconcileCart(saved: SavedLine[], products: Product[]): CartLine[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return saved.flatMap(({ id, qty }) => {
    const product = byId.get(id);
    return product?.inStock && qty > 0 ? [{ product, qty: Math.min(Math.floor(qty), maxQty(product)) }] : [];
  });
}

export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
