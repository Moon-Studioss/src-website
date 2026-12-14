import { Brain, Code2, Cpu, FlaskConical, Monitor, Smartphone, type LucideIcon } from "lucide-react";
import type { Project } from "@/lib/db/schema";
import { isKind, tagOf, type Kind } from "@/lib/projects";

const LOOK: Record<Kind, { color: string; icon: LucideIcon }> = {
  web: { color: "var(--cat-web)", icon: Code2 },
  app: { color: "var(--cat-app)", icon: Smartphone },
  ml: { color: "var(--cat-ml)", icon: Brain },
  iot: { color: "var(--cat-iot)", icon: Cpu },
  software: { color: "var(--cat-desktop)", icon: Monitor },
  model: { color: "#BE185D", icon: FlaskConical },
};

export type CardData = Pick<Project, "title" | "description" | "category" | "tag" | "image">;

const lookOf = (p: CardData) => {
  const kind = isKind(p.category) ? p.category : "software";
  return { ...LOOK[kind], tag: tagOf(p), tint: `color-mix(in srgb, ${LOOK[kind].color} 12%, white)` };
};

/** The photo, or the icon of its type. A broken photo link hides itself and the icon behind it shows. */
export function ProjectPicture({ p, iconSize, className }: { p: CardData; iconSize: number; className: string }) {
  const { color, icon: Icon, tint } = lookOf(p);
  return (
    <div className={`relative grid place-items-center overflow-hidden ${className}`} style={{ background: tint }}>
      <Icon size={iconSize} strokeWidth={1.5} style={{ color }} />
      {p.image && <img key={p.image} src={p.image} alt="" loading="lazy" draggable={false} onError={(e) => { e.currentTarget.style.display = "none"; }} className="absolute inset-0 h-full w-full object-cover" />}
    </div>
  );
}

export function ProjectTag({ p }: { p: CardData }) {
  const { color, tint, tag } = lookOf(p);
  return <span className="block w-fit max-w-full truncate text-[12px] font-semibold px-2 py-0.5 rounded-md" style={{ color, background: tint }}>{tag}</span>;
}

// One project, as students see it. The admin form shows the same card as a preview.
export function ProjectCard({ p }: { p: CardData }) {
  return (
    <div className="h-full flex flex-col bg-white rounded-3xl border border-[var(--rule)] overflow-hidden select-none">
      {/* In the fixed-height phone deck the picture takes whatever the text leaves */}
      <ProjectPicture p={p} iconSize={56} className="flex-1 min-h-28 md:flex-none md:h-40 grid-texture" />
      <div className="p-5 flex flex-col items-start gap-2">
        <ProjectTag p={p} />
        <h3 className="font-display text-xl font-bold leading-tight text-[var(--ink)] line-clamp-2 break-words">{p.title}</h3>
        <p className="text-sm leading-relaxed text-[var(--mute)] line-clamp-4 break-words">{p.description}</p>
      </div>
    </div>
  );
}
