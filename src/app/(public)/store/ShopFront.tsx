"use client";

import { useSearchParams } from "next/navigation";
import { searchProducts, sectionOf, type Section } from "@/lib/store";
import { useStore } from "./StoreContext";
import { CatalogView } from "./CatalogView";
import { CategoryStrip } from "./CategoryView";

const Mark = ({ children }: { children: string }) => <strong className="hl whitespace-nowrap font-semibold text-[var(--ink)]">{children}</strong>;

const COPY: Record<Section, { title: string; sub: React.ReactNode; art?: string; noun: string }> = {
  parts: { title: "Components", noun: "part", sub: <>
    Sensors, boards, motors and modules for <Mark>school and B.Tech projects</Mark>.
  </> },
  "3d": { title: "Printables", sub: "3D-printed cases, mounts and parts, ready to use.", art: "/categories/3d-print.webp", noun: "printable" },
};

// /store: all Components. ?s=3d: all Printables. ?q=: search results from both.
export function ShopFront() {
  const { products, categories, section } = useStore();
  const q = (useSearchParams().get("q") ?? "").trim();

  // key: a new search, or switching between Components and Printables, starts with fresh filters
  if (q) return <CatalogView key={`q ${q}`} title={`Results for “${q}”`} products={searchProducts(products, q)} noun="item" />;

  const { title, sub, art, noun } = COPY[section];
  return (
    <CatalogView
      key={section}
      title={title}
      sub={sub}
      art={art}
      nav={<CategoryStrip section={section} />}
      products={products.filter((p) => sectionOf(p, categories) === section)}
      noun={noun}
    />
  );
}
