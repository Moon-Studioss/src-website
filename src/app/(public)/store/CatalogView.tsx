"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpDown, Check as Tick, ChevronDown, Package, SlidersHorizontal, X } from "lucide-react";
import type { Product } from "@/lib/db/schema";
import { filterSort, noFilters, priceStops, sectionOf, type Filters, type Sort } from "@/lib/store";
import { PriceFilter } from "./PriceFilter";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreContext";

const SORTS: [Sort, string][] = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["name", "Name: A to Z"],
];

/** Each distinct value of a product field with how many products have it, most common first. */
function tally(products: Product[], field: "category" | "brand"): [string, number][] {
  const n = new Map<string, number>();
  for (const p of products) { const v = p[field]; if (v) n.set(v, (n.get(v) ?? 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

// One collapsible block of the filter panel
function Group({ title, open = true, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-t border-[var(--rule)] py-4 first:border-0 first:pt-0 last:pb-0">
      <summary className="flex items-center justify-between cursor-pointer list-none rounded text-sm font-bold text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={16} aria-hidden className="text-[var(--mute)] transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div role="group" aria-label={title} className="mt-2.5">{children}</div>
    </details>
  );
}

// One row of the panel: a tick box, or an on/off switch for a choice that stands alone
function Check({ label, count, checked, onChange, toggle }: { label: string; count: number; checked: boolean; onChange: () => void; toggle?: boolean }) {
  const focus = "outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--ink)]";
  const n = <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-[var(--paper-2)] px-1.5 text-xs font-semibold text-[var(--mute)] tabular group-has-[:checked]/row:bg-white group-has-[:checked]/row:text-[var(--ink)]">{count}</span>;
  return (
    <label className="group/row -mx-2 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[15px] leading-snug text-[var(--ink)] cursor-pointer transition-colors hover:bg-[var(--paper)] has-[:checked]:bg-[var(--hi-soft)] has-[:checked]:font-semibold max-lg:py-2.5">
      {!toggle && (
        <span className="relative grid shrink-0 place-items-center">
          <input type="checkbox" checked={checked} onChange={onChange} className={`peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-[6px] border-[1.5px] border-[var(--mute)] bg-white transition-colors group-hover/row:border-[var(--ink)] checked:border-[var(--ink)] checked:bg-[var(--ink)] ${focus}`} />
          <Tick aria-hidden size={12} strokeWidth={4} className="pointer-events-none absolute scale-50 text-[var(--hi)] opacity-0 transition peer-checked:scale-100 peer-checked:opacity-100" />
        </span>
      )}
      <span className={`min-w-0 break-words ${toggle ? "" : "flex-1"}`}>{label}</span>
      {n}
      {toggle && (
        <span className="relative ml-auto shrink-0">
          <input type="checkbox" role="switch" checked={checked} onChange={onChange} className={`peer block h-6 w-10 cursor-pointer appearance-none rounded-full bg-[#8A94A6] transition-colors checked:bg-[var(--ink)] ${focus}`} />
          <span aria-hidden className="pointer-events-none absolute left-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition peer-checked:translate-x-4 peer-checked:bg-[var(--hi)]" />
        </span>
      )}
    </label>
  );
}

// Page heading, then a product grid with a filter sidebar and sort. Used by Components, Printables, category pages and search.
// Ticked categories each get their own heading.
export function CatalogView({ title, sub, art, crumb, nav, products, noun = "part" }: { title: string; sub?: React.ReactNode; art?: string; crumb?: { href: string; label: string }; nav?: React.ReactNode; products: Product[]; noun?: string }) {
  const [f, setF] = useState<Filters>(noFilters);
  const [sheet, setSheet] = useState(false);
  const top = useRef<HTMLElement>(null);
  const shown = useMemo(() => filterSort(products, f), [products, f]);
  const categories = useMemo(() => tally(products, "category"), [products]);
  const brands = useMemo(() => tally(products, "brand"), [products]);
  const store = useStore();
  const filters = store.section !== "3d"; // Printables has too few products to filter: sort only
  // The slider runs over the whole Components store, so it is the same on every category page.
  // `products` is in there too because search results can also hold printables.
  const stops = useMemo(() => priceStops([...store.products.filter((p) => sectionOf(p, store.categories) === store.section), ...products]), [store.products, store.categories, store.section, products]);

  const active = Number(f.inStockOnly) + Number(f.min != null || f.max != null) + f.categories.length + f.brands.length;
  // Results start at the top of this block, so bring it back if the page is scrolled past it
  const update = (next: Filters) => {
    setF(next);
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };
  const reset = () => update({ ...noFilters, sort: f.sort });
  const groups = f.categories.length
    ? categories.filter(([c]) => f.categories.includes(c)).map(([c]) => ({ heading: c, items: shown.filter((p) => p.category === c) })).filter((g) => g.items.length > 0)
    : [{ heading: null, items: shown }];

  const panel = (
    <div>
      {categories.length > 1 && (
        <Group title="Category">
          {categories.map(([c, n]) => (
            <Check key={c} label={c} count={n} checked={f.categories.includes(c)} onChange={() => update({ ...f, categories: toggle(f.categories, c) })} />
          ))}
        </Group>
      )}
      {stops.length > 0 && (
        <Group title="Price">
          <PriceFilter stops={stops} min={f.min} max={f.max} onChange={(min, max) => update({ ...f, min, max })} />
        </Group>
      )}
      <Group title="Availability" open={false}>
        <Check toggle label="In stock only" count={products.filter((p) => p.inStock).length} checked={f.inStockOnly} onChange={() => update({ ...f, inStockOnly: !f.inStockOnly })} />
      </Group>
      {brands.length > 1 && (
        <Group title="Brand" open={false}>
          {brands.map(([b, n]) => (
            <Check key={b} label={b} count={n} checked={f.brands.includes(b)} onChange={() => update({ ...f, brands: toggle(f.brands, b) })} />
          ))}
        </Group>
      )}
    </div>
  );

  return (
    <>
    <div className="grid-texture-faint border-b border-[var(--rule)]">
      <div className="relative max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-7">
        {art && <img src={art} alt="" className="pointer-events-none absolute right-4 md:right-10 top-3 md:top-4 h-20 md:h-28 max-w-[34%] object-contain drop-shadow-[0_10px_8px_rgb(22_35_58/.22)]" />}
        <div className={art ? "max-w-[64%] md:max-w-[70%]" : ""}>
          <nav aria-label="Breadcrumb" className="text-sm text-[var(--mute)]">
            <Link href="/" className="font-semibold hover:text-[var(--ink)]">Home</Link> <span aria-hidden>›</span>{" "}
            {crumb && <><Link href={crumb.href} className="font-semibold hover:text-[var(--ink)]">{crumb.label}</Link> <span aria-hidden className="max-md:hidden">›</span>{" "}</>}
            {/* Phones: under a category the heading right below already says it, and it would wrap */}
            <span aria-current="page" className={crumb ? "max-md:sr-only" : ""}>{title}</span>
          </nav>
          <h1 className="mt-1.5 font-display text-3xl md:text-5xl font-extrabold leading-[1.05] text-[var(--ink)] break-words">{title}</h1>
          {sub && <p className="mt-1.5 md:mt-2 text-[15px] md:text-lg max-w-[68ch] text-pretty text-[var(--mute)]">{sub}</p>}
        </div>
        {nav}
      </div>
    </div>
    <section ref={top} className="max-w-7xl mx-auto px-4 md:px-6 pt-5 md:pt-8">
      <div className="flex gap-8 items-start">
        {filters && <aside aria-label="Filters" className="hidden lg:block w-60 shrink-0 sticky top-[calc(var(--nav-h)+1rem)] max-h-[calc(100svh-var(--nav-h)-2rem)] overflow-y-auto rounded-2xl border border-[var(--rule)] bg-white p-5">
          <div className="flex items-center justify-between h-6 mb-4">
            <h2 className="font-display text-lg font-extrabold text-[var(--ink)]">Filters</h2>
            {active > 0 && <button type="button" onClick={reset} className="text-sm font-semibold text-[var(--ink)] underline underline-offset-4">Clear all</button>}
          </div>
          {panel}
        </aside>}

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 sm:gap-3 mb-4">
            <p role="status" className="max-[339px]:sr-only shrink-0 text-sm text-[var(--mute)]">{shown.length} {noun}{shown.length === 1 ? "" : "s"}</p>
            <div className="flex min-w-0 items-center gap-2">
              {filters && <button type="button" onClick={() => setSheet(true)} className="press shrink-0 lg:hidden h-10 px-3 sm:px-4 rounded-full border border-[var(--rule)] bg-white text-sm font-semibold inline-flex items-center gap-2">
                {active > 0 ? <span className="grid place-items-center min-w-5 h-5 px-1 rounded-full bg-[var(--ink)] text-white text-xs">{active}</span> : <SlidersHorizontal size={16} />} Filters
              </button>}
              {/* The select is the whole pill, so a click anywhere opens it; icon, label and arrow are laid on top */}
              <label className="relative min-w-0 text-sm text-[var(--ink)]">
                <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 sm:left-3.5 z-10 flex items-center gap-2 text-[var(--mute)]">
                  <ArrowUpDown size={15} className="max-[374px]:hidden" /><span className="hidden sm:inline">Sort by</span>
                </span>
                <select
                  value={f.sort}
                  onChange={(e) => update({ ...f, sort: e.target.value as Sort })}
                  className="sort-select peer h-10 w-full cursor-pointer truncate rounded-full border border-[var(--rule)] bg-white pl-8 max-[374px]:pl-3.5 pr-9 sm:pl-[5.6rem] sm:pr-11 font-semibold outline-none transition-colors hover:border-[var(--ink)] focus-visible:border-[var(--ink)] focus-visible:ring-4 focus-visible:ring-[var(--hi-soft)] open:border-[var(--ink)]"
                  aria-label="Sort by"
                >
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <span aria-hidden className="pointer-events-none absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-[var(--hi)] transition-transform duration-200 peer-open:rotate-180 motion-reduce:transition-none">
                  <ChevronDown size={15} strokeWidth={2.6} />
                </span>
              </label>
            </div>
          </div>

          {shown.length === 0 ? (
            <div className="py-20 text-center rounded-3xl border border-dashed border-[var(--rule)] bg-white">
              <Package size={40} className="mx-auto mb-3 text-[var(--rule)]" />
              <p className="font-semibold text-[var(--ink)]">{products.length === 0 ? `No ${noun}s here yet` : "Nothing matches these filters"}</p>
              {active > 0 && (
                <button onClick={reset} className="press mt-4 h-10 px-5 rounded-full border border-[var(--ink)] text-sm font-semibold">Clear filters</button>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {groups.map(({ heading, items }) => (
                <section key={heading ?? "all"} aria-label={heading ?? undefined}>
                  {heading && <h2 className="mb-5 font-display text-2xl md:text-3xl font-extrabold text-[var(--ink)]">{heading}</h2>}
                  <div className={`grid grid-cols-2 sm:grid-cols-3 ${filters ? "xl:grid-cols-4" : "lg:grid-cols-4 xl:grid-cols-5"} gap-3 md:gap-4`}>
                    {items.map((p) => <ProductCard key={p.id} product={p} />)}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Phones: filters in a bottom sheet */}
      <AnimatePresence>
        {sheet && (
          <div className="fixed inset-0 z-[60] flex items-end lg:hidden" onKeyDown={(e) => { if (e.key === "Escape") setSheet(false); }} role="dialog" aria-modal="true" aria-label="Filters">
            <motion.div className="absolute inset-0 bg-[var(--ink)]/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div
              className="relative w-full max-h-[85vh] bg-white rounded-t-3xl flex flex-col"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--rule)]">
                <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">Filters</h2>
                <button onClick={() => setSheet(false)} aria-label="Close filters" autoFocus className="press grid place-items-center w-10 h-10 rounded-full hover:bg-[var(--paper-2)]"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-5">{panel}</div>
              <div className="flex gap-3 px-5 pt-3 border-t border-[var(--rule)]" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
                {active > 0 && <button type="button" onClick={reset} className="press shrink-0 h-12 px-5 rounded-2xl border border-[var(--rule)] font-semibold text-[var(--ink)]">Clear all</button>}
                <button onClick={() => setSheet(false)} className="press flex-1 h-12 rounded-2xl bg-[var(--ink)] text-white font-bold">Show {shown.length} {noun}{shown.length === 1 ? "" : "s"}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
    </>
  );
}
