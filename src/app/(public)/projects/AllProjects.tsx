"use client";

import { useSearchParams } from "next/navigation";
import type { Project } from "@/lib/db/schema";
import { LEVELS } from "@/lib/projects";
import { LevelSwitch, NoProjects, ProjectLink } from "@/components/Portfolio";

export function AllProjects({ projects }: { projects: Project[] }) {
  // The side lives in the address, so a shared link or the back button opens the same one
  const asked = useSearchParams().get("level");
  const level = LEVELS.find((l) => l.id === asked)?.id ?? LEVELS[0].id;
  const items = projects.filter((p) => p.level === level);

  return (
    <main className="min-h-svh bg-[var(--paper)] grid-texture-faint">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 md:pt-28 pb-16 md:pb-24">
        <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-4xl md:text-5xl font-extrabold text-[var(--ink)]">Projects we&apos;ve built</h1>
            <p className="mt-2 text-[var(--mute)]">Pick one you like, and we&apos;ll build yours the same way.</p>
          </div>
          <LevelSwitch level={level} onPick={(l) => window.history.replaceState(null, "", `?level=${l}`)} />
        </div>
        {items.length === 0 ? <NoProjects level={level} /> : (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">{items.map((p) => <ProjectLink key={p.id} p={p} />)}</div>
        )}
      </div>
    </main>
  );
}
