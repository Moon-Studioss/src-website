"use client";

import { Fragment, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useInView, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowRight, Cog, FlaskConical, Heart, X } from "lucide-react";
import type { Project } from "@/lib/db/schema";
import { formHref, HOME_COUNT, isKind, KINDS, LEVELS, type Level } from "@/lib/projects";
import { ProjectCard } from "./ProjectCard";

const LEVEL_ICON = { eng: Cog, stem: FlaskConical };

// Engineering (B.Tech) or STEM (school) projects
export function LevelSwitch({ level, onPick }: { level: Level; onPick: (l: Level) => void }) {
  return (
    <div role="group" aria-label="Project type" className="relative grid grid-cols-2 w-full md:w-[23rem] h-14 p-1 rounded-full border border-[var(--rule)] bg-white shadow-[0_10px_30px_-22px_rgb(22_35_58/.5)]">
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[var(--hi)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
        style={{ transform: level === LEVELS[1].id ? "translateX(100%)" : "none" }}
      />
      {LEVELS.map(({ id, label, who }) => {
        const Icon = LEVEL_ICON[id];
        return (
          <button
            key={id}
            type="button"
            aria-pressed={level === id}
            onClick={() => onPick(id)}
            className={`press relative z-10 flex items-center justify-center gap-2.5 rounded-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] transition-colors ${level === id ? "text-[var(--ink)]" : "text-[var(--mute)] hover:text-[var(--ink)]"}`}
          >
            <Icon size={20} strokeWidth={2.2} aria-hidden />
            <span className="leading-tight">
              <span className="block text-sm md:text-[15px] font-semibold">{label}</span>
              <span className="block text-[11px] opacity-80">{who}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// Phones: a Tinder-style deck. Right = "I want something like this" → form.
function SwipeDeck({ items }: { items: Project[] }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [top, setTop] = useState(0);
  const [exitDir, setExitDir] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const seen = useInView(deckRef, { once: true, amount: 0.6 });

  const p = items[top % items.length];
  const one = items.length === 1;

  const go = (dir: 1 | -1) => {
    setExitDir(dir);
    if (dir === 1) {
      setChosen(isKind(p.category) && p.category !== "model" ? KINDS[p.category] : p.title);
      setTimeout(() => router.push(formHref(p.category)), reduced ? 0 : 450);
    }
    setTop((t) => t + 1);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 90 || info.velocity.x > 500) go(1);
    else if (info.offset.x < -90 || info.velocity.x < -500) go(-1);
  };

  return (
    <div className="md:hidden">
      <div ref={deckRef} className="relative h-[340px]">
        {/* the (up to) two cards waiting underneath */}
        {[2, 1].filter((k) => k < items.length).map((k) => (
          <div
            key={`${top + k}`}
            className="absolute inset-0"
            style={{ transform: `translateY(${k * 10}px) scale(${1 - k * 0.04})`, opacity: 1 - k * 0.25 }}
            aria-hidden
          >
            <ProjectCard p={items[(top + k) % items.length]} />
          </div>
        ))}
        <AnimatePresence custom={exitDir}>
          <motion.div
            key={top}
            className="absolute inset-0 touch-pan-y cursor-grab active:cursor-grabbing"
            drag="x"
            dragSnapToOrigin
            onDragEnd={onDragEnd}
            whileDrag={{ rotate: 0 }}
            style={{ zIndex: 10 }}
            initial={false}
            animate={seen && top === 0 && !reduced ? { x: [0, -18, 14, 0], rotate: [0, -3, 2, 0] } : { x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            custom={exitDir}
            variants={{
              gone: (dir: number) =>
                reduced ? { opacity: 0 } : { x: dir * 420, rotate: dir * 18, opacity: 0, transition: { duration: 0.35 } },
            }}
            exit="gone"
          >
            <ProjectCard p={p} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" onClick={() => go(-1)} disabled={one} className="press h-12 flex-1 rounded-full border border-[var(--rule)] bg-white font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40">
          <X size={18} /> Next
        </button>
        <span className="text-sm tabular text-[var(--mute)] w-14 text-center">{(top % items.length) + 1} / {items.length}</span>
        <button type="button" onClick={() => go(1)} className="press h-12 flex-1 rounded-full bg-[var(--hi)] text-[var(--ink)] font-semibold inline-flex items-center justify-center gap-2">
          <Heart size={18} /> I want this
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-3 h-5 text-center text-sm text-[var(--mute)]">
        {chosen ? `Opening the form for ${chosen}…` : "Swipe right on a project you like"}
      </p>
    </div>
  );
}

// A card that opens the request form with its type picked. Outline drawn inside the edge, so a scrolling row can't cut it off.
export function ProjectLink({ p, className = "" }: { p: Project; className?: string }) {
  return (
    <Link href={formHref(p.category)} className={`block rounded-3xl transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ink)] ${className}`}>
      <ProjectCard p={p} />
    </Link>
  );
}

export function NoProjects({ level }: { level: Level }) {
  return (
    <div className="grid min-h-[18rem] place-items-center content-center gap-4 rounded-3xl border border-dashed border-[var(--mute)]/40 bg-white/60 p-8 text-center">
      <p className="max-w-[34ch] text-[var(--ink)]">
        <strong className="block font-display text-xl">No {LEVELS.find((l) => l.id === level)?.label} projects here yet</strong>
        <span className="mt-1 block text-[var(--mute)]">Tell us what you need, and we&apos;ll build it for you.</span>
      </p>
      <Link href="/submit" className="press inline-flex h-11 items-center rounded-full bg-[var(--hi)] px-6 font-semibold text-[var(--ink)]">Build your project</Link>
    </div>
  );
}

// Opens /projects on the side that is showing. Dark pill, because a yellow arrow is hard to see on white.
function MoreLink({ level, className }: { level: Level; className: string }) {
  return (
    <Link href={`/projects?level=${level}`} className={`press group h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--ink)] px-5 font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 ${className}`}>
      More <span className="sr-only">{LEVELS.find((l) => l.id === level)?.label} projects</span>
      <ArrowRight size={20} strokeWidth={2.6} aria-hidden className="text-[var(--hi)] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </Link>
  );
}

export default function Portfolio({ projects }: { projects: Project[] }) {
  const [level, setLevel] = useState<Level>(LEVELS[0].id);
  const all = projects.filter((p) => p.level === level);
  const items = all.slice(0, HOME_COUNT);
  const more = all.length > HOME_COUNT;
  const rowRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0); // 0 = start, 1 = end of the row
  // Slim bar under the row: press or drag to a side of it to see the cards on that side
  const seek = (e: PointerEvent<HTMLDivElement>) => {
    const row = rowRef.current;
    if (!row || !(e.buttons & 1)) return;
    const bar = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    row.scrollTo({ left: e.clientX > bar.left + bar.width / 2 ? row.scrollWidth : 0, behavior: "smooth" });
  };

  return (
    <section id="work" className="py-16 md:py-24 bg-[var(--paper-2)] border-y border-[var(--rule)] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-extrabold text-[var(--ink)]">Projects we&apos;ve built</h2>
            <p className="mt-2 text-[var(--mute)] max-w-[52ch]">Like one of these? Tell us, and we&apos;ll build yours the same way.</p>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-4">
            <LevelSwitch level={level} onPick={(l) => { setLevel(l); setProgress(0); }} />
            {/* invisible, not removed, so the switch stays put */}
            <MoreLink level={level} className={`hidden md:inline-flex ${more ? "" : "invisible"}`} />
          </div>
        </div>
        {items.length === 0 ? <NoProjects level={level} /> : (
          // key: each side starts from its first card
          <Fragment key={level}>
            <SwipeDeck items={items} />
            {more && <div className="mt-4 text-center md:hidden"><MoreLink level={level} className="inline-flex" /></div>}
            {/* PC: 3 cards in view, the rest scroll sideways */}
            <div
              ref={rowRef}
              onScroll={(e) => { const el = e.currentTarget; setProgress(el.scrollLeft / (el.scrollWidth - el.clientWidth || 1)); }}
              className="hidden md:flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pt-1"
            >
              {items.map((p) => <ProjectLink key={p.id} p={p} className="snap-start shrink-0 w-[calc((100%-3rem)/3)]" />)}
            </div>
            {/* Thumb = the 3 cards in view. Mouse only: the keyboard moves the row by going from card to card */}
            {items.length > 3 && (
              <div aria-hidden onPointerDown={seek} onPointerMove={seek} className="hidden md:block mt-4 mx-auto w-40 py-4 cursor-pointer touch-none select-none">
                <div className="h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--ink)]"
                    style={{ width: `${(3 / items.length) * 100}%`, transform: `translateX(${progress * (items.length / 3 - 1) * 100}%)` }}
                  />
                </div>
              </div>
            )}
          </Fragment>
        )}
      </div>
    </section>
  );
}
