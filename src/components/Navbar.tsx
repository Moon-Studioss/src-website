"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

const pill = [
  { href: "/", label: "Home" },
  { href: "/store", label: "Store" },
  { href: "/store?s=3d", label: "Printables" },
  { href: "/submit", label: "Build" },
] as const;
const links = [
  { href: "/#work", label: "Our work" },
  { href: "/status", label: "Track project" },
];

// Stays on screen while scrolling. Home page: the whole bar (wordmark, pill, plain links), plus the
// Printables announcement above it. Every other public page: just the floating pill.
// Phones get the dock instead of the pill (BottomTabBar.tsx).
export default function Navbar({ active }: { active?: (typeof pill)[number]["href"] }) {
  const home = active === "/";
  const [scrolled, setScrolled] = useState(false);
  const [promoOn, setPromoOn] = useState(home);
  const showPromo = promoOn && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The Printables bar is a 20-second announcement, then it folds away for good
  useEffect(() => {
    if (!home) return;
    const t = setTimeout(() => setPromoOn(false), 20_000);
    return () => clearTimeout(t);
  }, [home]);

  return (
    <>
    {/* Off the home page only the pill is there, so clicks beside it must reach the page underneath */}
    <header className={`fixed inset-x-0 top-0 z-50 ${home ? "" : "pointer-events-none"}`}>
      {/* Printables announcement (home page only). Folds away after 20s, or as soon as the page scrolls. */}
      {home && (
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
      <div className={`border-b transition-colors duration-200 ${home && scrolled ? "bg-[var(--paper)]/95 backdrop-blur border-[var(--rule)]" : "border-transparent"}`}>
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-14 flex items-center md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4">
          {home && (
            <Link href="/" className="flex items-baseline gap-1 select-none md:justify-self-start">
              <span className="font-display text-xl font-extrabold text-[var(--ink)]">SRC</span>
              <span className="text-base text-[var(--mute)] tracking-tight">e-solutions</span>
            </Link>
          )}
          <nav aria-label="Site" className="hidden md:block md:col-start-2">
            <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl border border-[var(--ink)] bg-white text-sm text-[var(--ink)] whitespace-nowrap shadow-[0_10px_24px_-14px_rgb(22_35_58/.45)]">
              {pill.map(({ href, label }) => {
                const build = href === "/submit";
                const on = active === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={on ? "page" : undefined}
                    // Next leaves the scroll position alone when the link is the page you are on
                    onClick={on ? () => window.scrollTo({ top: 0 }) : undefined}
                    className={`px-3 lg:px-4 py-2 rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                      build ? "font-bold bg-[var(--hi)] hover:bg-[#FFC81F]" : on ? "font-semibold bg-[var(--ink)] text-white" : "font-semibold hover:bg-[var(--paper-2)]"
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </nav>
          {home && (
            <div className="hidden md:flex items-center justify-self-end gap-5 xl:gap-7 whitespace-nowrap">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="text-sm text-[var(--ink)]/80 hover:text-[var(--ink)] transition-colors"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
    {home && <div aria-hidden className={`transition-[height] duration-300 motion-reduce:transition-none ${promoOn ? "h-11" : "h-0"}`} />}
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
