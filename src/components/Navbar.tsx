"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

// Fixed top bar. Desktop: links + CTA. Mobile: just the wordmark —
// navigation lives in the bottom tab bar (BottomTabBar.tsx).
export default function Navbar({ hideStore = false, promo = false }: { hideStore?: boolean; promo?: boolean } = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [promoOn, setPromoOn] = useState(promo);
  const showPromo = promoOn && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The Printables bar is a 20-second announcement, then it folds away for good
  useEffect(() => {
    if (!promo) return;
    const t = setTimeout(() => setPromoOn(false), 20_000);
    return () => clearTimeout(t);
  }, [promo]);

  const links = [
    { href: "/#how-it-works", label: "How it works" },
    { href: "/#work", label: "Our work" },
    ...(hideStore ? [] : [{ href: "/store", label: "Store" }]),
    { href: "/status", label: "Track project" },
  ];

  return (
    <>
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-200 border-b ${
        scrolled ? "bg-white border-[var(--rule)]" : "border-transparent"
      }`}
    >
      {/* Printables announcement (home page only). Folds away after 20s, or as soon as the page scrolls. */}
      {promo && (
        <div className={`grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${showPromo ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <Link
              href="/store?s=3d"
              tabIndex={showPromo ? undefined : -1}
              aria-label="Introducing Printables: precision 3D-printed essentials, ready to use. Shop now"
              className="group h-11 px-4 bg-[var(--ink)] text-white flex items-center md:justify-center gap-3 text-[15px] md:text-base"
            >
              {/* Phones: the message loops sideways behind faded edges; the Shop now button stays put */}
              <span className="promo-window flex-1 md:flex-none min-w-0 overflow-hidden">
                <span className="promo-track flex w-max">
                  <PromoText />
                  <PromoText className="md:hidden" />
                </span>
              </span>
              <span className="shrink-0 h-7 px-3 rounded-full bg-[var(--hi)] text-[var(--ink)] text-sm font-bold inline-flex items-center gap-1">
                Shop now <span aria-hidden className="transition-transform group-hover:translate-x-0.5">&rarr;</span>
              </span>
            </Link>
          </div>
        </div>
      )}
      <nav className="max-w-6xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-baseline gap-1 select-none">
          <span className="font-display text-xl font-extrabold text-[var(--ink)]">SRC</span>
          <span className="text-base text-[var(--mute)] tracking-tight">e-solutions</span>
        </Link>

        <div className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm text-[var(--mute)] hover:text-[var(--ink)] transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </div>

        <Link
          href="/submit"
          className="hidden md:inline-flex paper-btn text-sm font-bold px-5 py-2.5 tracking-tight"
        >
          Submit project
        </Link>
      </nav>
    </header>
    {promo && <div aria-hidden className={`transition-[height] duration-300 motion-reduce:transition-none ${promoOn ? "h-11" : "h-0"}`} />}
    </>
  );
}

function PromoText({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`shrink-0 flex items-center gap-2.5 pr-10 md:pr-0 whitespace-nowrap ${className}`}>
      <span className="w-2 h-2 rounded-full bg-[#D6322C]" />
      <span className="font-display font-extrabold tracking-tight">Introducing Printables</span>
      <span className="text-white/70">&middot; Precision 3D-printed essentials, ready to use.</span>
    </span>
  );
}
