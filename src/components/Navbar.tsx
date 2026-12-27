"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Hammer, MapPin, Menu, MessageCircle, Package, Search, ShoppingCart, X } from "lucide-react";
import { useStore, WHATSAPP_NUMBER } from "@/app/(public)/store/StoreContext";
import { CATEGORY_ART, inr, searchProducts, whatsappLink } from "@/lib/store";

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]";

// Shop header, three rows on desktop: notice strip, logo + search + cart, categories + links.
// The strip closes after 6 seconds or with its X, and shows again on the next page load.
// Until then it scrolls away and the other two rows stay (negative sticky top = the strip's height).
// Phones: strip, logo row and search only; the dock (BottomTabBar.tsx) has the links.
export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const params = useSearchParams();
  const { section, count, total, bump, setCartOpen } = useStore();
  const q = pathname === "/store" ? (params.get("q") ?? "") : "";
  const project = pathname === "/build" || pathname === "/submit"; // about a project, not shopping: no search, no cart
  const inStore = pathname.startsWith("/store") && !q;

  const [strip, setStrip] = useState(true);
  const [held, setHeld] = useState(false); // pointer or keyboard is on it: don't take a link away mid-click
  useEffect(() => {
    if (!strip || held) return;
    const t = setTimeout(() => setStrip(false), 6000);
    return () => clearTimeout(t);
  }, [strip, held]);

  const links = [
    { href: "/", label: "Home", on: pathname === "/" },
    { href: "/store", label: "Components", on: inStore && section === "parts" },
    { href: "/store?s=3d", label: "Printables", on: inStore && section === "3d" },
    { href: "/#new", label: "New arrivals", on: false },
    { href: "/projects", label: "Our work", on: pathname === "/projects" },
  ];

  return (
    // The project form has its own small header on phones (submit/page.tsx)
    <header className={`relative z-50 bg-white md:sticky transition-[top] duration-300 motion-reduce:transition-none ${strip ? "md:-top-9" : "md:top-0"} ${pathname === "/submit" ? "max-md:hidden" : ""}`}>
      {/* 1. Notice strip */}
      <div inert={!strip} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
        className={`notice overflow-hidden bg-[var(--ink)] text-white text-[13px] transition-[height] duration-300 motion-reduce:transition-none ${strip ? "h-8 md:h-9" : "h-0"}`}>
        <div className="relative max-w-7xl mx-auto px-4 md:px-6 h-8 md:h-9 flex items-center justify-center md:justify-between gap-6 whitespace-nowrap">
          {WHATSAPP_NUMBER ? (
            <a href={whatsappLink(WHATSAPP_NUMBER, "Hi! I have a question.")} target="_blank" rel="noopener noreferrer" className="hidden md:inline-flex items-center gap-2 font-medium text-white/85 hover:text-white">
              <MessageCircle size={15} aria-hidden /> Help on WhatsApp
            </a>
          ) : <span className="hidden md:block" />}
          <Link href="/store?s=3d" className="group inline-flex items-center gap-2">
            <span className="font-semibold">New: Printables</span>
            <span className="hidden lg:inline text-white/70">3D-printed essentials, ready to use</span>
            <span className="font-bold text-[var(--hi)]">Shop now <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">&rarr;</span></span>
          </Link>
          <div className="flex items-center gap-3 max-md:absolute max-md:right-1.5">
            <a href="https://maps.app.goo.gl/eCW1CFXnV53qjFi26?g_st=aw" target="_blank" rel="noopener noreferrer" className="hidden md:inline-flex items-center gap-2 font-medium text-white/85 hover:text-white">
              <MapPin size={15} aria-hidden /> Visit us in Vijayawada
            </a>
            <button type="button" onClick={() => setStrip(false)} aria-label="Close this notice" className="press grid h-8 w-8 md:-mr-2 place-items-center rounded-full text-[#9AA3B2] hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Logo, search, track, cart */}
      <div className="border-b border-[var(--rule)]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 max-md:min-h-14 pt-1.5 pb-2.5 md:py-0 md:h-[72px] flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 lg:gap-x-10 gap-y-1.5 md:gap-y-3">
          <Link href="/" className={`shrink-0 select-none rounded ${ring}`}>
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className="font-display text-[26px] md:text-3xl font-extrabold tracking-tight text-[var(--ink)]"><span className="hl">SRC</span></span>
              <span className="text-lg md:text-xl font-medium tracking-tight text-[var(--ink)]">e-solutions</span>
            </span>
          </Link>

          {/* key: the box follows the address, e.g. Back from one search to another */}
          {!project && <SearchBox key={q} q={q} />}

          <div className="flex shrink-0 items-center gap-1 md:gap-2 text-sm font-semibold text-[var(--ink)]">
            <Link href="/status" aria-current={pathname.startsWith("/status") ? "page" : undefined} className={`hidden md:inline-flex h-11 items-center gap-2 rounded-xl px-3 hover:bg-[var(--paper-2)] ${ring}`}>
              <MapPin size={20} aria-hidden /> Track
            </Link>
            {!project && <button type="button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`} className={`press inline-flex h-11 items-center gap-2.5 rounded-xl px-3 max-md:-mr-3 hover:bg-[var(--paper-2)] ${ring}`}>
              <span className="relative">
                <ShoppingCart size={22} aria-hidden />
                {count > 0 && <span key={bump} className="absolute -right-2.5 -top-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--hi)] px-1 text-[11px] font-bold tabular animate-in zoom-in-50 duration-200">{count}</span>}
              </span>
              <span className="tabular">{count > 0 ? inr(total) : "Cart"}</span>
            </button>}
          </div>
        </div>
      </div>

      {/* 3. Categories and links (desktop) */}
      <div className="hidden md:block border-b border-[var(--rule)]">
        <div className="max-w-7xl mx-auto px-6 h-12 flex items-stretch">
          <Categories />
          <nav aria-label="Site" className="flex-1 flex items-center gap-1 lg:gap-3 px-2 lg:px-6 text-[15px] font-semibold text-[var(--ink)] whitespace-nowrap">
            {links.map(({ href, label, on }) => (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                // Next leaves the scroll position alone when the link is the page you are on
                onClick={on ? () => window.scrollTo({ top: 0 }) : undefined}
                className={`px-2 lg:px-3 py-1.5 rounded-lg transition-colors ${on ? "" : "hover:bg-[var(--paper-2)]"} ${label === "Our work" ? "hidden lg:block" : ""} ${ring}`}
              >
                <span className={on ? "hl" : ""}>{label}</span>
              </Link>
            ))}
          </nav>
          <Link href="/build" aria-current={pathname === "/build" ? "page" : undefined} className="flex shrink-0 items-center gap-2 bg-[var(--hi)] px-4 lg:px-6 text-[15px] font-bold text-[var(--ink)] transition-colors hover:bg-[#FFC81F] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ink)]">
            <Hammer size={18} aria-hidden /> Build a project
          </Link>
        </div>
      </div>
    </header>
  );
}

// Search with a live list: every product that matches what is typed so far. Enter or the button opens the full results page.
function SearchBox({ q }: { q: string }) {
  const { products, openProduct } = useStore();
  const [text, setText] = useState(q);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const typed = text.trim();
  const show = open && typed !== "";
  const hits = show ? searchProducts(products, typed) : [];

  useEffect(() => {
    if (!show) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [show]);

  // Up and Down walk from the box through the list, Escape closes it
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!show) return;
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); input.current?.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const stops = [input.current, ...(box.current?.querySelectorAll<HTMLElement>("li button") ?? [])];
    stops[stops.indexOf(document.activeElement as HTMLInputElement) + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
  };

  return (
    <div ref={box} onKeyDown={onKeyDown} onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
      className="relative order-last md:order-none min-w-0 md:min-w-[auto] basis-full md:basis-auto md:flex-1 md:max-w-xl">
      {/* Phones: min-w-0 lets the box shrink to the screen, and the button is just the icon */}
      <Form action="/store" role="search" onSubmit={() => setOpen(false)} className="flex items-center h-11 md:h-12 rounded-xl border border-[var(--rule)] bg-white p-1 pl-1 md:pl-3.5 shadow-[0_6px_16px_-12px_rgb(22_35_58/.45)] transition-colors focus-within:border-[var(--ink)] focus-within:ring-4 focus-within:ring-[var(--hi-soft)]">
        <Search size={19} aria-hidden className="hidden md:block shrink-0 text-[var(--mute)]" />
        <input ref={input} name="q" type="search" required value={text} onChange={(e) => { setText(e.target.value); setOpen(true); }} onClick={() => setOpen(true)} aria-label="Search the store" placeholder="Search sensors, boards, prints" autoComplete="off" enterKeyHint="search"
          className="min-w-0 flex-1 h-full bg-transparent px-3 max-[359px]:pr-0 max-[359px]:placeholder:text-sm text-base md:text-[15px] text-[var(--ink)] placeholder:text-[var(--mute)] outline-none" />
        <button aria-label="Search" className="press grid shrink-0 place-items-center h-full w-11 md:w-auto md:px-4 lg:px-7 rounded-lg bg-[var(--ink)] text-white text-sm font-bold hover:bg-[#223353] outline-none focus-visible:ring-2 focus-visible:ring-[var(--hi)]"><Search size={19} aria-hidden className="md:hidden" /><span className="hidden md:inline">Search</span></button>
      </Form>
      {show && (
        <div className="absolute inset-x-0 top-full z-10 mt-2 max-h-[min(26rem,50svh)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--rule)] bg-white p-2 shadow-[0_24px_40px_-20px_rgb(22_35_58/.45)]">
          <p role="status" className="px-3 py-1.5 text-[13px] font-semibold text-[var(--mute)] break-words">{hits.length ? `${hits.length} item${hits.length === 1 ? "" : "s"}` : `Nothing found for “${typed}”`}</p>
          <ul>
            {hits.map((p) => (
              <li key={p.id}>
                {/* detail 0 = opened with the keyboard: focus comes back to the box when the product closes */}
                <button type="button" onClick={(e) => { if (e.detail === 0) input.current?.focus(); setOpen(false); openProduct(p.slug ?? p.id); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] text-[var(--ink)] hover:bg-[var(--hi-soft)] focus-visible:bg-[var(--hi-soft)] ${ring}`}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center">{p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" className="max-h-11 max-w-11 object-contain" /> : <Package size={22} aria-hidden className="text-[var(--rule)]" />}</span>
                  <span className="min-w-0 flex-1 font-semibold leading-snug line-clamp-2">{p.name}</span>
                  <span className="shrink-0 text-right font-semibold tabular">{inr(p.price)}{!p.inStock && <span className="block text-xs text-[var(--mute)]">Out of stock</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// "All categories": every category with products, split into Components and Printables
function Categories() {
  const { categories, products, tileImages } = useStore();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const groups = [
    { title: "Components", href: "/store", section: "parts" },
    { title: "Printables", href: "/store?s=3d", section: "3d" },
  ].map((g) => ({
    ...g,
    items: categories
      .filter((c) => c.slug && c.section === g.section)
      .map((c) => ({ c, n: products.filter((p) => p.category === c.name).length }))
      .filter((x) => x.n > 0),
  })).filter((g) => g.items.length > 0);

  return (
    <div ref={box} className="relative w-48 lg:w-64 shrink-0" onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button ref={button} type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-full w-full items-center gap-3 bg-[var(--paper-2)] px-4 text-[15px] font-semibold text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ink)]">
        <Menu size={20} aria-hidden /> All categories
        <ChevronDown size={17} aria-hidden className={`ml-auto transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full w-72 max-h-[calc(100svh-11rem)] overflow-y-auto rounded-b-2xl border border-t-0 border-[var(--rule)] bg-white p-2 shadow-[0_24px_40px_-20px_rgb(22_35_58/.45)] animate-in fade-in duration-150">
          {groups.map((g) => (
            <div key={g.title} className="py-1">
              <Link href={g.href} onClick={() => setOpen(false)} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-bold text-[var(--ink)] hover:bg-[var(--paper)] ${ring}`}>
                {g.title} <span className="font-semibold text-[var(--mute)]">See all</span>
              </Link>
              <ul>
                {g.items.map(({ c, n }) => {
                  const src = c.image ?? CATEGORY_ART[c.slug!] ?? tileImages[c.id];
                  return (
                    <li key={c.id}>
                      <Link href={`/store/c/${c.slug}`} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-[15px] text-[var(--ink)] hover:bg-[var(--hi-soft)] ${ring}`}>
                        <span className="grid h-9 w-11 shrink-0 place-items-center">{src && <img src={src} alt="" className="max-h-9 max-w-11 object-contain" />}</span>
                        <span className="flex-1">{c.name}</span>
                        <span className="text-xs font-semibold text-[var(--mute)] tabular">{n}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
