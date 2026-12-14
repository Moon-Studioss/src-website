// "Projects we've built": shared by the home page, the admin page and its server actions.

/** The two sides of the home-page switch. Engineering comes first because most visitors are B.Tech students. */
export const LEVELS = [
  { id: "eng", label: "Engineering", who: "B.Tech" },
  { id: "stem", label: "STEM", who: "School" },
] as const;
export type Level = (typeof LEVELS)[number]["id"];

/** Projects the home page shows on each side, newest first. The rest are on /projects. */
export const HOME_COUNT = 6;

/** Kinds of project and the name each one gets on the card. All but "model" are also categories in the request form. */
export const KINDS = { iot: "IoT", web: "Web App", app: "Mobile App", ml: "ML / AI", software: "Software", model: "Working Model" } as const;
export type Kind = keyof typeof KINDS;
export const isKind = (v: string): v is Kind => Object.hasOwn(KINDS, v);

/** What the label on a project says: the owner's own words, or the name of its kind */
export const tagOf = (p: { tag: string | null; category: string }) => p.tag || KINDS[isKind(p.category) ? p.category : "software"];

/** Next project for the idea machine. `seen` has the latest first; about half of the list is kept back, so it doesn't repeat itself. */
export function pickNext<T extends { id: string }>(pool: T[], seen: string[], rand = Math.random): T | undefined {
  const skip = seen.filter((id) => pool.some((p) => p.id === id)).slice(0, Math.floor(pool.length / 2));
  const from = pool.filter((p) => !skip.includes(p.id));
  return from[Math.floor(rand() * from.length)];
}

/** Request form, already filled in with this project (SubmitForm.tsx reads it) */
export const formHref = (p: { title: string; description: string; category: string }) =>
  `/submit?${new URLSearchParams({ category: isKind(p.category) && p.category !== "model" ? p.category : "unsure", title: p.title, description: p.description })}`;

export type ProjectInput = { level: string; title: string; description: string; category: string; tag: string; image: string };
/** Photos are uploaded to UploadThing. Its own check is in lib/uploadthing.ts (projectPhoto); this one answers before anything is sent. */
export const PHOTO_MAX_MB = 2;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export function photoProblem(file: { size: number; type: string }): string | undefined {
  if (!PHOTO_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP photo.";
  const mb = file.size / 1024 / 1024;
  // Rounded up, or a photo just over the limit would read "this one is 2.0MB"
  if (mb > PHOTO_MAX_MB) return `This photo is ${(Math.ceil(mb * 10) / 10).toFixed(1)}MB. Choose one up to ${PHOTO_MAX_MB}MB.`;
}
/** Storage key of a photo we uploaded, to delete it again. Nothing for a link from anywhere else. */
export const uploadKey = (url: string | null | undefined) => url?.match(/^https:\/\/(?:[\w-]+\.ufs\.sh|utfs\.io)\/f\/([\w.-]+)$/)?.[1];

export const MAX = { title: 60, description: 160, tag: 20 };

/** Trims and checks the admin form. The message is shown to the owner as it is. */
export function cleanProject(input: ProjectInput): { error: string } | { data: { level: Level; title: string; description: string; category: Kind; tag: string | null; image: string | null } } {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const title = text(input.title), description = text(input.description), category = text(input.category), tag = text(input.tag), image = text(input.image);
  const level = LEVELS.find((l) => l.id === input.level)?.id;
  if (!level) return { error: "Choose Engineering or STEM." };
  if (!title) return { error: "Give the project a name." };
  if (!description) return { error: "Write one or two lines about the project." };
  if (!isKind(category)) return { error: "Choose the type of project." };
  if (title.length > MAX.title || description.length > MAX.description || tag.length > MAX.tag) return { error: "The text is too long to fit on the card." };
  if (image && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(image)) return { error: "Something is wrong with the photo. Remove it and choose it again." };
  return { data: { level, title, description, category, tag: tag || null, image: image || null } };
}
