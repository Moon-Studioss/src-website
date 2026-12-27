"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Full-size originals are in images/hero (not in git); these are cut out and compressed
const SLIDES = [
  { title: "Parts for your", key: "project", sub: "Sensors, boards and modules. Add to cart and check out without a login.", href: "/store", cta: "Shop components", img: "/hero/electronics.webp" },
  { title: "Make it", key: "move", sub: "Motors, servos and drivers for robots, cars and automation.", href: "/store/c/motors-actuators", cta: "Shop motors", img: "/hero/motors.webp" },
  { title: "Printed, ready to", key: "use", sub: "3D-printed cases, mounts and holders that fit your boards.", href: "/store?s=3d", cta: "Shop printables", img: "/hero/printables.webp" },
];
const EVERY = 6000;

// Home page main banner. A native sideways scroller (so phones just swipe) that moves on by itself.
// It waits while a mouse, finger or keyboard focus is on it, and never moves by itself for people who turned animations off.
// Dots only, on request: no arrows or pause button.
// Computers: sizes follow the screen height (svh), so the banner still fits the first screen on a short laptop.
export function HeroSlider() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: ((i + SLIDES.length) % SLIDES.length) * el.clientWidth, behavior: still ? "instant" : "smooth" });
  };

  useEffect(() => {
    if (held || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) go(active + 1); }, EVERY);
    return () => clearInterval(t);
  }, [active, held]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative overflow-hidden rounded-3xl bg-[var(--ink)] text-white col-span-2 lg:col-span-1 lg:row-span-2"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld(true); }}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setHeld(true); }}
      onBlur={() => setHeld(false)}
    >
      <span aria-hidden className="absolute right-[-8%] top-1/2 h-[125%] w-[68%] -translate-y-1/2" style={{ background: "radial-gradient(closest-side, rgb(255 212 59 / .26), transparent)" }} />
      <div
        ref={track}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onTouchStart={() => setHeld(true)}
        onTouchEnd={() => setHeld(false)}
        onTouchCancel={() => setHeld(false)}
        className="relative flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain no-scrollbar"
      >
        {SLIDES.map((s, i) => {
          const Title = i === 0 ? "h1" : "h2";
          const on = i === active;
          return (
            <div key={s.href} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${SLIDES.length}`} aria-hidden={!on} className="relative flex w-full shrink-0 overflow-hidden snap-start snap-always items-center min-h-[256px] md:min-h-[420px] lg:min-h-[340px]">
              <img src={s.img} alt="" fetchPriority={i === 0 ? "high" : "low"} className="absolute right-[-12%] top-[44%] w-[54%] md:right-[2%] md:top-1/2 md:h-[90%] md:w-[53%] -translate-y-1/2 object-contain drop-shadow-[0_22px_18px_rgb(0_0_0/.45)]" />
              <div className="relative p-5 pb-12 pr-0 md:p-12 md:pb-20 lg:pt-[clamp(16px,calc(16px+(100svh-650px)*.2),48px)] lg:pb-[clamp(52px,calc(52px+(100svh-650px)*.2),80px)] xl:pl-16 max-w-[56%] md:max-w-[50%]">
                <Title className="font-display text-balance text-[clamp(25px,7.6vw,34px)] md:text-[56px] lg:text-[clamp(42px,calc(42px+(100svh-650px)*.17),56px)] xl:text-[clamp(42px,calc(42px+(100svh-650px)*.17),68px)] font-extrabold leading-[1.02] text-white">{s.title} <span className="text-[var(--hi)]">{s.key}</span></Title>
                <p className="mt-2 md:mt-4 lg:mt-[clamp(8px,2svh,16px)] max-w-[34ch] text-sm md:text-lg xl:text-[clamp(17px,2.5svh,20px)] text-white/75">{s.sub}</p>
                <Link href={s.href} tabIndex={on ? undefined : -1} className="press mt-4 md:mt-7 lg:mt-[clamp(18px,3.4svh,28px)] inline-grid h-11 md:h-12 place-items-center rounded-full bg-[var(--hi)] px-4 min-[360px]:px-5 md:px-7 text-sm min-[360px]:text-[15px] md:text-base whitespace-nowrap font-bold text-[var(--ink)] hover:bg-[#FFC81F] outline-none focus-visible:ring-4 focus-visible:ring-white/60">{s.cta}</Link>
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-1.5 left-4 md:bottom-6 md:left-11 xl:left-[60px] flex">
          {SLIDES.map((s, i) => (
            <button key={s.href} type="button" onClick={() => go(i)} aria-label={`Banner ${i + 1}: ${s.title} ${s.key}`} aria-current={i === active} className="group grid h-9 min-w-6 place-items-center px-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--hi)]">
              <span className={`block h-2 rounded-full transition-all duration-300 ${i === active ? "w-6 bg-[var(--hi)]" : "w-2 bg-white/40 group-hover:bg-white/70"}`} />
            </button>
          ))}
      </div>
    </section>
  );
}
