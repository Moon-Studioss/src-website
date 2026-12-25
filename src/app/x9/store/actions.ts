"use server";

import { db, withRetry } from "@/lib/db";
import { products, productCategories } from "@/lib/db/schema";
import { and, asc, eq, isNull, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isDocLink, sectionOf, uniqueSlug, type Section, type Spec } from "@/lib/store";

const refresh = () => {
  revalidatePath("/x9/store");
  revalidatePath("/x9/3d-print");
  revalidatePath("/", "layout"); // products are fetched in the public layout
};

const SECTION_NAME: Record<Section, string> = { parts: "Components", "3d": "3D Print" };

// Creates the category (with its URL name) in this section if it is new; no-op if it exists here.
// A name taken by the other tab is refused, or the product would silently land in that tab.
async function ensureCategory(name: string, section: Section) {
  const n = name.trim();
  if (!n) return;
  const rows = await withRetry(() => db.select({ name: productCategories.name, slug: productCategories.slug, section: productCategories.section }).from(productCategories));
  const existing = rows.find((r) => r.name === n);
  if (existing) {
    if (sectionOf({ category: n }, rows) !== section) throw new Error(`"${n}" is a ${SECTION_NAME[section === "3d" ? "parts" : "3d"]} category. Pick another name.`);
    return;
  }
  const slug = uniqueSlug(n, new Set(rows.map((r) => r.slug ?? "")));
  const [created] = await withRetry(() => db.insert(productCategories).values({ name: n, slug, section }).onConflictDoNothing().returning());
  return created;
}

/** Products and categories of one store tab, for that tab's admin page. */
export async function getSection(section: Section) {
  await requireAdmin();
  const [allProducts, allCategories] = await Promise.all([
    withRetry(() => db.select().from(products).orderBy(asc(products.name))),
    withRetry(() => db.select().from(productCategories).orderBy(asc(productCategories.name))),
  ]);
  return {
    products: allProducts.filter((p) => sectionOf(p, allCategories) === section),
    categories: allCategories.filter((c) => c.section === section),
  };
}

// ─── Category Actions ─────────────────────────────────────────────

export async function addCategory(name: string, section: Section) {
  await requireAdmin();
  const trimmed = name.trim();
  if (!trimmed) return { error: "Category name is required" };
  const category = await ensureCategory(trimmed, section);
  if (!category) return { error: "Category already exists" };
  refresh();
  return { success: true, category };
}

export async function setCategoryImage(id: string, image: string) {
  await requireAdmin();
  await withRetry(() => db.update(productCategories).set({ image: image || null }).where(eq(productCategories.id, id)));
  refresh();
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  await withRetry(() => db.delete(productCategories).where(eq(productCategories.id, id)));
  refresh();
}

// ─── Product Actions ──────────────────────────────────────────────

type ProductInput = {
  name: string;
  description: string;
  price: number;           // rupees, from the form
  mrp: number | null;      // rupees, optional
  category: string;
  brand: string;
  sku: string;
  images: string[];
  highlights: string[];
  specs: Spec[];
  inStock: boolean;
  stock: number | null;    // how many are left; null = not counted
  featured: boolean;
  docUrl: string;          // Google Drive link, or ""
};

const isCount = (n: unknown): n is number | null => n === null || (Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 99_999);
// A sale can change the count while the owner is typing. Saving over it would bring sold parts back, so the count must
// still be what the owner saw.
const stillHas = (id: string, seen: number | null) => and(eq(products.id, id), seen === null ? isNull(products.stock) : eq(products.stock, seen));
const STOCK_MOVED = "The quantity changed while you were editing, probably a sale. Refresh the page and try again.";

// Everything except slug / timestamps, shaped for the table (money in paise)
const fields = (data: ProductInput) => {
  const docUrl = data.docUrl.trim();
  if (!isDocLink(docUrl)) throw new Error("Document link must be a Google Drive or Google Docs link (https://drive.google.com/...)");
  if (!isCount(data.stock)) throw new Error("Quantity must be a whole number, 0 or more");
  return {
  name: data.name,
  description: data.description || null,
  price: Math.round(data.price * 100),
  mrp: data.mrp && data.mrp > data.price ? Math.round(data.mrp * 100) : null,
  category: data.category.trim() || null,
  brand: data.brand.trim() || null,
  sku: data.sku.trim() || null,
  images: JSON.stringify(data.images) as any, // existing storage format, decoded by Drizzle on read
  highlights: data.highlights,
  specs: data.specs,
  inStock: data.inStock && data.stock !== 0,
  stock: data.stock,
  featured: data.featured,
  docUrl: docUrl || null,
  };
};

const takenSlugs = async () =>
  new Set((await withRetry(() => db.select({ slug: products.slug }).from(products))).map((r) => r.slug ?? ""));

export async function addProduct(data: ProductInput, section: Section) {
  await requireAdmin();
  await ensureCategory(data.category, section);
  await withRetry(async () => db.insert(products).values({ ...fields(data), slug: uniqueSlug(data.name, await takenSlugs()) }));
  refresh();
}

/** `seenStock`: the quantity the form was opened with */
export async function updateProduct(id: string, data: ProductInput, section: Section, seenStock: number | null): Promise<{ error?: string }> {
  await requireAdmin();
  await ensureCategory(data.category, section);
  // The slug is set once so links keep working after a rename; fill it in only if missing.
  const [current] = await withRetry(() => db.select({ slug: products.slug }).from(products).where(eq(products.id, id)));
  const slug = current?.slug ?? uniqueSlug(data.name, await takenSlugs());
  const { stock, inStock, ...rest } = fields(data);
  const recount = stock !== seenStock;
  const saved = await withRetry(() => db.update(products)
    .set({ ...rest, slug, updatedAt: new Date(), ...(recount ? { stock, inStock } : { inStock: sql`${inStock}::boolean and coalesce(${products.stock}, 1) > 0` }) })
    .where(recount ? stillHas(id, seenStock) : eq(products.id, id)).returning({ id: products.id }));
  refresh();
  return saved.length ? {} : { error: STOCK_MOVED };
}

/** Quantity typed in the product list. More than 0 puts the product in stock, 0 takes it out, empty stops counting. */
export async function setProductStock(id: string, stock: number | null, seenStock: number | null): Promise<{ error?: string }> {
  await requireAdmin();
  if (!isCount(stock)) return { error: "Quantity must be a whole number, 0 or more" };
  const saved = await withRetry(() => db.update(products)
    .set({ stock, updatedAt: new Date(), ...(stock === null ? {} : { inStock: stock > 0 }) })
    .where(stillHas(id, seenStock)).returning({ id: products.id }));
  refresh();
  return saved.length ? {} : { error: STOCK_MOVED };
}

export async function toggleProductStock(id: string, inStock: boolean) {
  await requireAdmin();
  await withRetry(() => db.update(products).set({ inStock, updatedAt: new Date() })
    .where(and(eq(products.id, id), inStock ? or(isNull(products.stock), ne(products.stock, 0)) : undefined)));
  refresh();
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  try {
    await withRetry(() => db.delete(products).where(eq(products.id, id)));
  } catch (error: any) {
    // Re-throw with the actual underlying error message so it shows up on the screen
    throw new Error(`Delete failed: ${error.message || error.toString()}`);
  }
  refresh();
}
