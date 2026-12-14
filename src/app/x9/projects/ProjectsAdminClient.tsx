"use client";

import { useState, useTransition } from "react";
import { FolderKanban, ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { ProjectCard, ProjectPicture, ProjectTag } from "@/components/ProjectCard";
import { uploadFiles } from "@/components/ui/uploadthing";
import type { Project } from "@/lib/db/schema";
import { cleanProject, HOME_COUNT, isKind, KINDS, LEVELS, MAX, PHOTO_MAX_MB, PHOTO_TYPES, photoProblem, type Level, type ProjectInput } from "@/lib/projects";
import { deleteProject, saveProject } from "./actions";

const label = "block text-xs font-semibold text-[var(--mute)] mb-1.5 uppercase tracking-wider";
const field = "w-full text-sm bg-white border border-[var(--rule)] px-4 py-2.5 rounded-lg outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all";
const ghost = "press px-4 py-2 text-sm font-semibold border border-[var(--rule)] rounded-lg bg-white text-[var(--ink)] hover:bg-[var(--hi-soft)]";
const dialog = "m-auto w-[calc(100%-2rem)] rounded-2xl bg-white text-[var(--ink)] shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm";
// Native dialog: keeps focus inside, closes on Escape
const open = (d: HTMLDialogElement | null) => { if (d && !d.open) d.showModal(); };

type Form = ProjectInput & { id?: string };

// The "Projects we've built" section of the home page
export function ProjectsAdminClient({ projects }: { projects: Project[] }) {
  const [level, setLevel] = useState<Level>(LEVELS[0].id);
  const [form, setForm] = useState<Form | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null); // picked, not uploaded yet
  const [photoError, setPhotoError] = useState("");
  const [pct, setPct] = useState<number | null>(null); // upload progress
  const [isPending, startTransition] = useTransition();
  const of = (l: Level) => projects.filter((p) => p.level === l);
  const shown = of(level);
  const groups = [
    { title: "On the home page", note: `The ${HOME_COUNT} newest`, items: shown.slice(0, HOME_COUNT) },
    { title: "Only on the More page", note: "Older ones move here by themselves", items: shown.slice(HOME_COUNT) },
  ].filter((g) => g.items.length);
  const tab = LEVELS.find((l) => l.id === level)!;

  const pick = (file?: File) => {
    const problem = file && photoProblem(file);
    setPhotoError(problem ?? "");
    if (problem) return; // keeps the photo that was there
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(file ? { file, url: URL.createObjectURL(file) } : null);
  };
  const fresh = () => { setError(""); pick(); };
  const add = () => { fresh(); setForm({ level, title: "", description: "", category: level === "stem" ? "model" : "iot", tag: "", image: "" }); };
  const edit = (p: Project) => { fresh(); setForm({ id: p.id, level: p.level, title: p.title, description: p.description, category: p.category, tag: p.tag ?? "", image: p.image ?? "" }); };
  const set = (patch: Partial<Form>) => setForm((f) => f && { ...f, ...patch });

  // Runs the action; closes the window when it worked, shows why when it did not
  const run = (action: () => Promise<string | void>, done: () => void) => startTransition(async () => {
    setError("");
    try {
      const problem = await action();
      if (problem) setError(problem); else done();
    } catch {
      setError("That did not go through. Check your internet, or log in again and retry.");
    }
  });
  const save = (f: Form) => run(async () => {
    const { id, ...input } = f;
    const checked = cleanProject(input); // before the upload, so a mistake in the text does not leave a spare photo in storage
    if ("error" in checked) return checked.error;
    if (photo) {
      setPct(0);
      try {
        const [up] = await uploadFiles("projectPhoto", { files: [photo.file], onUploadProgress: (e) => setPct(Math.round(e.progress)) });
        input.image = up.ufsUrl;
        set({ image: up.ufsUrl }); pick(); // it is in storage now: if saving fails, trying again must not upload it twice
      } catch (e) {
        return `The photo did not upload. ${e instanceof Error ? e.message : ""}`;
      } finally {
        setPct(null);
      }
    }
    return saveProject(input, id);
  }, () => { setLevel(f.level as Level); setForm(null); });
  const image = photo?.url ?? form?.image;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">Project</h1>
          <p className="text-sm text-[var(--mute)] mt-0.5">Manage &ldquo;Projects we&apos;ve built&rdquo; on the website</p>
        </div>
        <button onClick={add} className="flex items-center gap-2 press px-5 py-2.5 bg-[var(--hi)] text-[var(--ink)] text-sm font-bold rounded-lg shadow-sm hover:shadow-md"><Plus size={16} /> Add Project</button>
      </div>

      <div className="flex gap-6 border-b border-[var(--rule)] text-sm font-semibold">
        {LEVELS.map((l) => (
          <button key={l.id} onClick={() => setLevel(l.id)} aria-pressed={level === l.id} className={`pb-2 border-b-2 transition-colors ${level === l.id ? "text-[var(--ink)] border-[var(--hi)]" : "text-[var(--mute)] border-transparent hover:text-[var(--ink)]"}`}>
            {l.label} ({of(l.id).length})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="pop bg-white border border-[var(--rule)] rounded-xl p-10 text-center text-sm text-[var(--mute)]">
          <FolderKanban size={32} aria-hidden className="mx-auto mb-3 opacity-30" />
          No {tab.label} projects yet. Press &ldquo;Add Project&rdquo; to show the first one to {tab.who} students.
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.title} aria-label={g.title} className="bg-white border border-[var(--rule)] rounded-xl overflow-hidden">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-3 border-b border-[var(--rule)] bg-gray-50 text-sm">
              <h2 className="font-semibold text-[var(--ink)]">{g.title} <span className="font-normal text-[var(--mute)]">({g.items.length})</span></h2>
              <p className="text-xs text-[var(--mute)]">{g.note}</p>
            </div>
            <ul className="divide-y divide-[var(--rule)]">
              {g.items.map((p) => (
                <li key={p.id} className="relative grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_1fr_8rem_auto] items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-[var(--hi-soft)]/40 transition-colors">
                  <ProjectPicture p={p} iconSize={24} className="row-span-2 sm:row-span-1 self-start sm:self-center h-16 w-16 sm:w-[5.5rem] rounded-lg" />
                  <div className="min-w-0">
                    <h3 className="font-semibold text-[var(--ink)] break-words">{p.title}</h3>
                    <p className="mt-0.5 text-sm text-[var(--mute)] line-clamp-2 break-words">{p.description}</p>
                  </div>
                  <div className="col-start-2 sm:col-start-3 min-w-0"><ProjectTag p={p} /></div>
                  <div className="col-start-3 row-start-1 row-span-2 sm:col-start-4 sm:row-span-1 self-start sm:self-center flex flex-col sm:flex-row items-center gap-2">
                    {/* after: the whole row opens the form. No "press" here, its transform would shrink that area to the button */}
                    <button onClick={() => edit(p)} aria-label={`Edit ${p.title}`} className="inline-flex items-center gap-2 rounded-lg border border-[var(--rule)] bg-white p-2.5 sm:px-4 sm:py-2 text-sm font-semibold hover:bg-[var(--hi-soft)] transition-colors after:absolute after:inset-0"><Pencil size={15} aria-hidden /><span className="hidden sm:inline">Edit</span></button>
                    <button onClick={() => { setError(""); setDeleting(p); }} aria-label={`Delete ${p.title}`} title="Delete" className="relative z-[1] rounded-lg p-2.5 text-[var(--mute)] hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={16} aria-hidden /></button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {form && (
        <dialog ref={open} onCancel={(e) => { if (isPending) e.preventDefault(); }} onClose={() => setForm(null)} aria-labelledby="project-form-title" className={`${dialog} max-w-3xl max-h-[90vh]`}>
          <form onSubmit={(e) => { e.preventDefault(); save(form); }}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--rule)] sticky top-0 bg-white z-10">
              <h2 id="project-form-title" className="text-lg font-bold">{form.id ? "Edit Project" : "Add New Project"}</h2>
              <button type="button" disabled={isPending} onClick={() => setForm(null)} aria-label="Close" className="press p-2 rounded-lg text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--hi-soft)]"><X size={18} /></button>
            </div>
            <div className="grid gap-6 p-6 md:grid-cols-[1fr_17rem]">
              <div className="space-y-5">
                <fieldset>
                  <legend className={label}>Who is it for? *</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {LEVELS.map((l) => (
                      <label key={l.id} className="cursor-pointer rounded-lg border border-[var(--rule)] px-4 py-2.5 text-sm font-semibold has-[:checked]:border-[var(--ink)] has-[:checked]:bg-[var(--hi-soft)] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--hi-soft)]">
                        <input type="radio" name="level" value={l.id} checked={form.level === l.id} onChange={() => set({ level: l.id })} className="sr-only" />
                        {l.label} <span className="block text-xs font-normal text-[var(--mute)]">{l.who} students</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="block"><span className={label}>Project name *</span>
                  <input autoFocus required maxLength={MAX.title} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={form.level === "stem" ? "e.g. Automatic Street Light" : "e.g. Smart Attendance System"} className={field} />
                </label>
                <label className="block"><span className={label}>What it does *</span>
                  <textarea required rows={3} maxLength={MAX.description} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="One or two short lines" className={`${field} resize-none`} />
                  <span className="block text-right text-xs text-[var(--mute)] tabular">{form.description.length} / {MAX.description}</span>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block"><span className={label}>Type *</span>
                    <select value={form.category} onChange={(e) => set({ category: e.target.value })} className={`${field} cursor-pointer`}>
                      {Object.entries(KINDS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                  </label>
                  <label className="block"><span className={label}>Label on the card</span>
                    <input maxLength={MAX.tag} value={form.tag} onChange={(e) => set({ tag: e.target.value })} placeholder={isKind(form.category) ? KINDS[form.category] : ""} className={field} />
                  </label>
                </div>
                <div>
                  <span className={label}>Photo (optional)</span>
                  <div className="flex items-center gap-2">
                    <label className="press flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[var(--mute)]/60 bg-white px-4 py-2.5 text-sm hover:border-[var(--ink)] hover:bg-[var(--hi-soft)] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--hi)]/50">
                      <input type="file" accept={PHOTO_TYPES.join(",")} disabled={isPending} aria-describedby="photo-hint" className="sr-only"
                        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) pick(file); }} />
                      <ImagePlus size={20} aria-hidden className="shrink-0 text-[var(--mute)]" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{photo ? photo.file.name : image ? "Change photo" : "Choose a photo"}</span>
                        <span id="photo-hint" role="status" className={`block text-xs ${photoError ? "font-semibold text-[#B42318]" : "text-[var(--mute)]"}`}>{photoError || (photo ? `${(photo.file.size / 1024 / 1024).toFixed(1)}MB · click to change` : `JPG, PNG or WebP, up to ${PHOTO_MAX_MB}MB`)}</span>
                      </span>
                    </label>
                    {image && (
                      <button type="button" disabled={isPending} onClick={() => { pick(); set({ image: "" }); }} aria-label="Remove photo" className="press shrink-0 rounded-lg border border-red-100 bg-red-50 p-3 text-red-600 hover:bg-red-100"><Trash2 size={16} /></button>
                    )}
                  </div>
                </div>
              </div>
              <div className="self-start">
                <p className={label}>Preview</p>
                <ProjectCard p={{ ...form, image: image || null, title: form.title || "Project name", description: form.description || "What it does" }} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-[var(--rule)] bg-[var(--paper-2)] sticky bottom-0">
              {error && <p role="alert" className="mr-auto text-sm text-[#B42318]">{error}</p>}
              <button type="button" disabled={isPending} onClick={() => setForm(null)} className={`${ghost} disabled:opacity-40`}>Cancel</button>
              <button disabled={isPending} className="press px-6 py-2 text-sm font-bold bg-[var(--hi)] rounded-lg shadow-sm disabled:opacity-40">{pct != null ? `Uploading photo ${pct}%` : isPending ? "Saving..." : form.id ? "Save Changes" : "Add Project"}</button>
            </div>
          </form>
        </dialog>
      )}

      {deleting && (
        <dialog ref={open} onClose={() => setDeleting(null)} aria-labelledby="project-delete-title" className={`${dialog} max-w-sm p-6`}>
          <h2 id="project-delete-title" className="text-lg font-bold mb-2">Delete &ldquo;{deleting.title}&rdquo;?</h2>
          <p className="text-sm text-[var(--mute)] mb-6">It will be removed from the website for good.</p>
          {error && <p role="alert" className="mb-4 text-sm text-[#B42318]">{error}</p>}
          <div className="flex gap-3 justify-end">
            <button autoFocus onClick={() => setDeleting(null)} className={ghost}>Cancel</button>
            <button disabled={isPending} onClick={() => run(() => deleteProject(deleting.id), () => setDeleting(null))} className="press px-4 py-2 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-40">{isPending ? "Deleting..." : "Delete project"}</button>
          </div>
        </dialog>
      )}
    </div>
  );
}
