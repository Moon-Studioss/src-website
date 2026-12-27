"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ClipboardList, IndianRupee, MapPin, ShoppingCart } from "lucide-react";
import type { Product, ProductCategory } from "@/lib/db/schema";
import { CATEGORY_ART, filterSort, noFilters, popularProducts, sectionOf } from "@/lib/store";
import { useStore } from "./StoreContext";
import { HeroSlider } from "./HeroSlider";
import { ProductCard } from "./ProductCard";
import { ShopFacts } from "./ShopFacts";

const wrap = "max-w-7xl mx-auto px-4 md:px-6";
const bannerWrap = "w-full max-w-7xl lg:max-w-[1600px] mx-auto px-4 md:px-6";
const h2 = "font-display text-2xl md:text-4xl font-extrabold text-[var(--ink)]";

// The order route, same visual language as the landing page's project tracker.
// Step 2 is the one that matters (it is where the order happens), so it alone is yellow.
const STEPS = [
  { icon: ShoppingCart, title: "Add parts to your cart", sub: "Pick what you need" },
  { icon: MapPin, title: "Fill in delivery details", sub: "No login needed", key: true },
  { icon: ClipboardList, title: "Get your order ID", sub: "Track it any time" },
  { icon: IndianRupee, title: "Pay on delivery", sub: "Online payment is coming soon" },
];

function Row({ id, title, items, href }: { id?: string; title: string; items: Product[]; href?: string }) {
  if (items.length === 0) return null;
  return (
    <section id={id} className={`${wrap} mt-9 md:mt-16 max-md:scroll-mt-6`}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className={h2}>{title}</h2>
        {href && <Link href={href} className="shrink-0 pb-1 text-[15px] font-semibold text-[var(--ink)] underline decoration-[var(--hi)] decoration-[3px] underline-offset-4 hover:decoration-[var(--ink)]">See all</Link>}
      </div>
      {/* padding gives the hover lift and card shadow room inside the scroller */}
      <ul className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar fade-edges snap-x -mx-4 px-4 md:mx-0 md:px-0 pt-2 pb-6">
        {items.map((p) => (
          <li key={p.id} className="snap-start shrink-0 w-44 md:w-[232px]"><ProductCard product={p} /></li>
        ))}
      </ul>
    </section>
  );
}

// Desktop tile (phones get the carousel below)
function CategoryTile({ c, photo }: { c: ProductCategory; photo?: string }) {
  const art = !c.image && c.slug ? CATEGORY_ART[c.slug] : undefined;
  const label = <p className="mt-3 text-sm lg:text-[17px] font-semibold text-[var(--ink)] leading-tight">{c.name}</p>;

  // Cut-out art floats above the name: no box. On hover (or keyboard focus) a soft yellow glow
  // blooms behind it and the part lifts and grows a little.
  if (art) {
    return (
      <Link href={`/store/c/${c.slug}`} className="press group block text-center outline-none">
        <div className="relative aspect-[4/3]">
          <span
            aria-hidden
            className="absolute -inset-x-[12%] -inset-y-[8%] rounded-full opacity-0 scale-75 transition duration-300 ease-out group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100"
            style={{ background: "radial-gradient(closest-side, rgb(255 212 59 / .85), rgb(255 226 110 / .45) 55%, transparent)", filter: "blur(6px)" }}
          />
          <img
            src={art}
            alt=""
            loading="lazy"
            className="relative h-full w-full object-contain p-[5%] drop-shadow-[0_10px_8px_rgb(22_35_58/.22)] transition duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.1] group-hover:drop-shadow-[0_18px_12px_rgb(22_35_58/.26)] group-focus-visible:-translate-y-1.5 group-focus-visible:scale-[1.1]"
          />
        </div>
        {label}
      </Link>
    );
  }

  // No art for this category (e.g. one the owner just added): boxed product photo, or a letter
  const boxed = c.image ?? photo;
  return (
    <Link href={`/store/c/${c.slug}`} className="press group block text-center">
      <div className="aspect-[4/3] rounded-2xl bg-[var(--paper-2)] border border-[var(--rule)] overflow-hidden grid place-items-center">
        {boxed
          ? <img src={boxed} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
          : <span aria-hidden className="font-display text-4xl md:text-5xl font-extrabold text-[var(--rule)]">{c.name.slice(0, 1)}</span>}
      </div>
      {label}
    </Link>
  );
}


// Phones only: a one-row carousel. The tile in the middle pops up on a soft yellow glow,
// the others shrink and blur. Tapping a side tile centres it; tapping the centred one opens it.
function CategoryCarousel({ items, tileImages }: { items: { c: ProductCategory }[]; tileImages: Record<string, string> }) {
  const ref = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollLeft = 0; // starts on the first category
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = el.scrollLeft + el.clientWidth / 2;
        let best = 0, d = Infinity;
        Array.from(el.children).forEach((li, i) => {
          const o = li as HTMLElement;
          const dist = Math.abs(o.offsetLeft + o.offsetWidth / 2 - mid);
          if (dist < d) { d = dist; best = i; }
        });
        setActive(best);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  const centre = (i: number) => {
    const el = ref.current, li = el?.children[i] as HTMLElement | undefined;
    if (el && li) el.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - el.clientWidth / 2, behavior: "smooth" });
  };

  return (
    <ul ref={ref} className="md:hidden flex items-center overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 py-5" style={{ paddingInline: "calc(50% - 4.5rem)" }}>
      {items.map(({ c }, i) => {
        const on = i === active;
        const src = c.image ?? (c.slug ? CATEGORY_ART[c.slug] : undefined) ?? tileImages[c.id];
        return (
          <li key={c.id} className="snap-center shrink-0 w-36">
            <Link
              href={`/store/c/${c.slug}`}
              onClick={(e) => { if (!on) { e.preventDefault(); centre(i); } }}
              className="relative block text-center outline-none transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.22,1,.36,1)] will-change-transform"
              style={{ transform: on ? "translateY(-6px) scale(1.12)" : "scale(.78)", opacity: on ? 1 : .6, filter: on ? "none" : "blur(1.5px)" }}
            >
              <span
                aria-hidden
                className="absolute inset-x-[-10%] top-[-12%] h-[70%] rounded-full transition-opacity duration-500 ease-out"
                style={{ opacity: on ? 1 : 0, background: "radial-gradient(closest-side, rgb(255 226 110 / .9), rgb(255 238 160 / .45) 60%, transparent)", filter: "blur(8px)" }}
              />
              <div className="relative aspect-[4/3]">
                {src
                  ? <img src={src} alt="" loading="lazy" className="h-full w-full object-contain p-[4%] drop-shadow-[0_10px_8px_rgb(22_35_58/.22)]" />
                  : <span aria-hidden className="grid h-full place-items-center font-display text-4xl font-extrabold text-[var(--rule)]">{c.name.slice(0, 1)}</span>}
              </div>
              <p className="relative mt-1 text-[13px] font-semibold text-[var(--ink)] leading-tight">{c.name}</p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// The home page's shop: banners, trust points, categories, product rows, then the way to /build and how ordering works.
export function HomeShop() {
  const { products, categories, tileImages } = useStore();
  const inStock = products.filter((p) => p.inStock);
  const parts = inStock.filter((p) => sectionOf(p, categories) === "parts");
  const prints = filterSort(inStock.filter((p) => sectionOf(p, categories) === "3d"), noFilters).slice(0, 10);
  const newest = filterSort(parts, { ...noFilters, sort: "newest" }).slice(0, 10); // printables have their own row
  // Until the owner features (Admin > Store) or sells enough to fill a row, show plain "Components", featured first
  const popular = popularProducts(products);
  const picks = popular.length >= 5 ? { title: "Popular right now", items: popular } : { title: "Components", items: filterSort(parts, noFilters).slice(0, 10) };
  const counted = categories
    .filter((c) => c.slug)
    .map((c) => ({ c, items: products.filter((p) => p.category === c.name) }))
    .filter((x) => x.items.length > 0)
    .sort((a, b) => b.items.length - a.items.length);
  // Phones start the carousel on Microcontrollers
  const ordered = [...counted].sort((a, b) => Number(/^microcontroller/i.test(b.c.name)) - Number(/^microcontroller/i.test(a.c.name)));

  return (
    <>
      {/* Computers: banners and facts fill the first screen, wider than the sections below (.first-screen in globals.css) */}
      <section className="first-screen grid-texture-faint">
        <div className={`${bannerWrap} pt-3 md:pt-6 lg:flex-1 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-[2fr_1fr] lg:grid-rows-2`}>
          <HeroSlider />
          {/* Side banners: each is one link. Phones: two small tiles side by side, text on top, picture below */}
          <Link href="/store?s=3d" className="press group relative flex min-h-[180px] md:min-h-[172px] lg:min-h-0 items-start md:items-center overflow-hidden rounded-3xl bg-[var(--hi)] p-4 md:p-6 lg:py-3 text-[var(--ink)] outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]">
            <span className="relative z-10 md:max-w-[56%] min-[100rem]:max-w-[48%]">
              <span className="block font-display text-lg min-[360px]:text-xl md:text-[28px] lg:text-[clamp(25px,4.2svh,28px)] xl:text-[clamp(25px,4.2svh,34px)] font-extrabold leading-tight">3D-printed parts</span>
              <span className="mt-1 hidden md:block text-[15px] xl:text-[17px] leading-snug">Cases, mounts and chassis</span>
              <span className="mt-1 md:mt-3 inline-block text-[13px] min-[360px]:text-sm md:text-base font-bold underline underline-offset-4">Shop printables</span>
            </span>
            <img src="/categories/3d-print.webp" alt="" className="absolute right-2 bottom-2 h-[76px] md:bottom-auto md:right-[3%] md:top-1/2 md:h-[86%] md:max-w-[44%] md:-translate-y-1/2 object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
          </Link>
          <Link href="/build" className="press group relative flex min-h-[180px] md:min-h-[172px] lg:min-h-0 items-start md:items-center overflow-hidden rounded-3xl border border-[var(--rule)] bg-white p-4 md:p-6 lg:py-3 text-[var(--ink)] outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]">
            <span className="relative z-10 md:max-w-[58%]">
              <span className="block font-display text-lg min-[360px]:text-xl md:text-[28px] lg:text-[clamp(25px,4.2svh,28px)] xl:text-[clamp(25px,4.2svh,34px)] font-extrabold leading-tight">Need it built?</span>
              <span className="mt-1 hidden md:block text-[15px] xl:text-[17px] leading-snug text-balance text-[var(--mute)]">We make the whole project for you</span>
              <span className="mt-1 md:mt-3 inline-block text-[13px] min-[360px]:text-sm md:text-base font-bold underline decoration-[var(--hi)] decoration-[3px] underline-offset-4">Build a project</span>
            </span>
            <img src="/categories/displays.webp" alt="" className="absolute -right-3 bottom-3 w-[74%] md:bottom-auto md:-right-[6%] md:top-1/2 md:w-[48%] md:-translate-y-1/2 -rotate-6 drop-shadow-[0_10px_8px_rgb(22_35_58/.22)] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
          </Link>
        </div>

        <ShopFacts />
      </section>

      {counted.length > 1 && (
        <section className="border-y border-[var(--rule)] bg-white py-8 md:py-12">
          <div className={`${wrap} overflow-x-clip`}>
            <h2 className={`${h2} mb-3 md:mb-7`}><span className="hl">Shop by category</span></h2>
            <CategoryCarousel items={ordered} tileImages={tileImages} />
            {/* One column per category (max 8 a row), so an added category does not wrap alone */}
            <div className="hidden md:grid gap-4 lg:gap-6" style={{ gridTemplateColumns: `repeat(${Math.min(counted.length, 8)}, minmax(0, 1fr))` }}>
              {counted.map(({ c }) => <CategoryTile key={c.id} c={c} photo={tileImages[c.id]} />)}
            </div>
          </div>
        </section>
      )}

      <Row {...picks} href="/store" />
      <Row id="new" title="New arrivals" items={newest} />
      <Row title="3D-printed and ready" items={prints} href="/store?s=3d" />

      {/* id: links to the idea machine shared before it moved to /build were /#ideas, so they land here */}
      <section id="ideas" className={`${wrap} mt-9 md:mt-16`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-3xl bg-[var(--ink)] p-6 md:p-10">
          <div>
            <h2 className="font-display text-2xl md:text-4xl font-extrabold text-white">No project idea? Here you go.</h2>
            <p className="mt-2 max-w-[52ch] text-[15px] md:text-lg text-white/75">Our idea machine picks one for you, and we can build it end to end.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/build" className="press grid h-12 place-items-center rounded-full bg-[var(--hi)] px-6 font-bold text-[var(--ink)]">Get an idea</Link>
            <Link href="/submit" className="press grid h-12 place-items-center rounded-full border border-white/40 px-6 font-semibold text-white">I have an idea</Link>
          </div>
        </div>
      </section>

      <section id="order" className={`${wrap} mt-9 md:mt-16`}>
        <h2 className={h2}>How to order</h2>
          <ol className="relative mt-4 md:mt-6 grid grid-cols-4 gap-2 md:gap-6 rounded-3xl border border-[var(--rule)] bg-white/90 px-2 py-4 md:px-8 md:py-7 shadow-[0_18px_40px_-28px_rgb(22_35_58/.45)]">
            {/* dashed route through the centres of the four nodes */}
            <span
              aria-hidden
              className="absolute left-[12.5%] right-[12.5%] top-[35px] md:top-[55px] h-[2px]"
              style={{ backgroundImage: "repeating-linear-gradient(90deg, color-mix(in srgb, var(--ink) 35%, transparent) 0 6px, transparent 6px 12px)" }}
            />
            {STEPS.map(({ icon: Icon, title, sub, key }, i) => (
              <li key={title} className="relative flex flex-col items-center text-center">
                <span
                  className={`relative grid place-items-center w-10 h-10 md:w-14 md:h-14 rounded-full ${key ? "route-now" : ""}`}
                  style={{ background: key ? "var(--hi)" : "#fff", border: key ? "none" : "2px solid var(--ink)", color: "var(--ink)" }}
                >
                  <Icon className="w-[18px] h-[18px] md:w-6 md:h-6" strokeWidth={2.2} />
                  <span aria-hidden className="absolute -top-1 -right-1 grid place-items-center w-[18px] h-[18px] md:w-6 md:h-6 rounded-full bg-[var(--ink)] text-[var(--hi)] text-[10px] md:text-xs font-bold ring-2 ring-white">{i + 1}</span>
                </span>
                <span className="sr-only">Step {i + 1}: </span>
                <p className="mt-2 md:mt-3 text-[12px] md:text-base font-semibold text-[var(--ink)] leading-tight">{title}</p>
                <p className="hidden md:block mt-1 text-sm text-[var(--mute)] leading-snug">{sub}</p>
              </li>
            ))}
          </ol>

      </section>
    </>
  );
}
