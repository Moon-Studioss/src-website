"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useStore } from "./StoreContext";
import { CatalogView } from "./CatalogView";

export function CategoryView({ slug }: { slug: string }) {
  const { categories, products } = useStore();
  const category = categories.find((c) => c.slug === slug);
  const strip = useRef<HTMLElement>(null);
  // On phones the strip scrolls sideways: bring the open category into view
  useEffect(() => {
    strip.current?.querySelector("[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [slug]);

  if (!category) {
    return (
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink)]">We couldn&apos;t find that category</h1>
        <Link href="/store" className="press mt-5 inline-grid place-items-center h-11 px-6 rounded-full border border-[var(--ink)] font-semibold">See all parts</Link>
      </section>
    );
  }

  // Sibling categories of the same store section (Components or Printables) that have products
  const is3d = category.section === "3d";
  const tabs = [
    { href: is3d ? "/store?s=3d" : "/store", label: is3d ? "All Printables" : "All parts", active: false },
    ...categories
      .filter((c) => c.slug && c.section === category.section && products.some((p) => p.category === c.name))
      .map((c) => ({ href: `/store/c/${c.slug}`, label: c.name, active: c.slug === slug })),
  ];

  return (
    <CatalogView
      title={category.name}
      crumb={
        <nav aria-label="Breadcrumb" className="text-sm text-[var(--mute)]">
          <Link href={is3d ? "/store?s=3d" : "/store"} className="font-semibold hover:text-[var(--ink)]">{is3d ? "Printables" : "Store"}</Link> <span aria-hidden>›</span> <span>{category.name}</span>
        </nav>
      }
      nav={
        // Scrolls sideways on phones, running to the screen edges
        <nav ref={strip} aria-label="Categories" className="-mx-4 px-4 md:-mx-6 md:px-6 py-1 mb-7 flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined}
              className={`press shrink-0 h-9 px-4 rounded-full text-sm font-semibold border grid place-items-center transition-colors ${
                t.active ? "bg-[var(--ink)] text-white border-[var(--ink)]" : "bg-white text-[var(--ink)] border-[var(--rule)] hover:border-[var(--ink)]"
              }`}>{t.label}</Link>
          ))}
        </nav>
      }
      products={products.filter((p) => p.category === category.name)}
    />
  );
}
