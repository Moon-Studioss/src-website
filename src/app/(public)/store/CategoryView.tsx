"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CATEGORY_ART, type Section } from "@/lib/store";
import { useStore } from "./StoreContext";
import { CatalogView } from "./CatalogView";

// Pills for every category of one store section (Components or Printables) that has products.
// `slug` marks the open one; without it "All" is marked.
export function CategoryStrip({ section, slug }: { section: Section; slug?: string }) {
  const { categories, products } = useStore();
  const strip = useRef<HTMLElement>(null);
  // On phones the strip scrolls sideways: bring the open category into view
  useEffect(() => {
    if (slug) strip.current?.querySelector("[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [slug]);

  const items = categories.filter((c) => c.slug && c.section === section && products.some((p) => p.category === c.name));
  if (items.length < 2) return null; // one category = the whole section, nothing to pick
  const tabs = [
    { href: section === "3d" ? "/store?s=3d" : "/store", label: "All", active: !slug },
    ...items.map((c) => ({ href: `/store/c/${c.slug}`, label: c.name, active: c.slug === slug })),
  ];
  return (
    // Scrolls sideways on phones, running to the screen edges
    <nav ref={strip} aria-label="Categories" className="-mx-4 px-4 md:-mx-6 md:px-6 py-1 mt-4 flex gap-2 overflow-x-auto no-scrollbar">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined}
          className={`press shrink-0 h-9 px-4 rounded-full text-sm font-semibold border grid place-items-center transition-colors ${
            t.active ? "bg-[var(--ink)] text-white border-[var(--ink)]" : "bg-white text-[var(--ink)] border-[var(--rule)] hover:border-[var(--ink)]"
          }`}>{t.label}</Link>
      ))}
    </nav>
  );
}

export function CategoryView({ slug }: { slug: string }) {
  const { categories, products } = useStore();
  const category = categories.find((c) => c.slug === slug);

  if (!category) {
    return (
      <section className="max-w-7xl mx-auto px-4 md:px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink)]">We couldn&apos;t find that category</h1>
        <Link href="/store" className="press mt-5 inline-grid place-items-center h-11 px-6 rounded-full border border-[var(--ink)] font-semibold">See all parts</Link>
      </section>
    );
  }

  const is3d = category.section === "3d";
  return (
    <CatalogView
      key={slug}
      title={category.name}
      art={category.image ?? CATEGORY_ART[slug]}
      crumb={is3d ? { href: "/store?s=3d", label: "Printables" } : { href: "/store", label: "Components" }}
      nav={<CategoryStrip section={is3d ? "3d" : "parts"} slug={slug} />}
      products={products.filter((p) => p.category === category.name)}
    />
  );
}
