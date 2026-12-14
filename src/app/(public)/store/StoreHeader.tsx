"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BottomTabBar } from "@/components/BottomTabBar";
import Navbar from "@/components/Navbar";
import { useStore } from "./StoreContext";

// The site pill with the current section marked, plus the category strip on pages inside a category.
// The cart opens from the floating bar (Cart.tsx).
export function StoreHeader() {
  const { categories, products, section } = useStore();
  const pathname = usePathname();
  const is3d = section === "3d";

  const inCategory = (name: string) => products.some((p) => p.category === name);
  // Inside a category the strip lists only that store section's categories (Components or Printables)
  const all = is3d ? { href: "/store?s=3d", label: "All Printables" } : { href: "/store", label: "All parts" };
  const tabs = [all, ...categories.filter((c) => c.slug && c.section === section && inCategory(c.name)).map((c) => ({ href: `/store/c/${c.slug}`, label: c.name }))];

  const chip = (active: boolean) =>
    `press shrink-0 h-9 px-4 rounded-full text-sm font-semibold border grid place-items-center transition-colors ${
      active ? "bg-[var(--ink)] text-white border-[var(--ink)]" : "bg-white text-[var(--ink)] border-[var(--rule)] hover:border-[var(--ink)]"
    }`;

  return (
    <>
      <Navbar active={is3d ? "/store?s=3d" : "/store"} />
      {/* The shop front has its own "Shop by category" section, so the strip is only for the pages inside a category */}
      {categories.length > 0 && pathname !== "/store" && (
        <div className="border-b border-[var(--rule)]">
          <nav aria-label="Categories" className="max-w-6xl mx-auto px-4 md:px-6 py-2.5 flex gap-2 overflow-x-auto no-scrollbar">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={t.href === pathname ? "page" : undefined} className={chip(t.href === pathname)}>{t.label}</Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}

// The phone dock, with Store or Printables marked. Last thing on the page: it also adds the space it covers.
export function StoreDock() {
  return <BottomTabBar section={useStore().section} />;
}
