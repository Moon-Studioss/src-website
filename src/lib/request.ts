import { BUDGET_LABELS, CATEGORY_LABELS } from "./utils/helpers.ts";
import { isStamped } from "./upload-sign.ts";

// The form checks these too, but anyone can send to the server without the form.
const DELIVERABLES = ["prototype", "complete", "modify", "demo", "unsure"];
const MAX = { title: 200, description: 10_000, techNotes: 3_000, studentName: 120, college: 200, extraNotes: 5_000 };
const NAMES: Record<keyof typeof MAX, string> = { title: "project title", description: "description", techNotes: "technical notes", studentName: "name", college: "college name", extraNotes: "extra notes" };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** Checks everything a student sends. The message is shown to the student as it is. */
export function cleanRequest(input: unknown) {
  const f = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const long = {} as Record<keyof typeof MAX, string>;
  for (const k of Object.keys(MAX) as (keyof typeof MAX)[]) {
    long[k] = text(f[k]);
    if (long[k].length > MAX[k]) return { error: `Your ${NAMES[k]} is too long. Keep it under ${MAX[k].toLocaleString("en-IN")} characters.` };
  }
  for (const k of ["title", "description", "studentName", "college"] as const) if (!long[k]) return { error: `Please fill in your ${NAMES[k]}.` };

  const phone = text(f.phone), whatsapp = text(f.whatsapp) || phone, email = text(f.email).toLowerCase();
  if (!/^\d{10}$/.test(phone) || !/^\d{10}$/.test(whatsapp)) return { error: "Enter a 10-digit phone number." };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a correct email address." };

  const deliverable = text(f.deliverable), budgetBand = text(f.budgetBand), deadline = text(f.deadline);
  if (!DELIVERABLES.includes(deliverable)) return { error: "Choose what you need from us." };
  if (!Object.hasOwn(BUDGET_LABELS, budgetBand)) return { error: "Choose a budget." };
  if (!isDay(deadline)) return { error: "Choose your deadline again." };

  // Only a file uploaded through our form (see upload-sign.ts), and one at most
  const files = Array.isArray(f.files) ? f.files : [];
  if (files.length > 1 || !files.every(isStamped)) return { error: "Your file needs to be attached again. Go back one step, remove it and choose it again." };

  const answers = f.branchAnswers && typeof f.branchAnswers === "object" ? Object.entries(f.branchAnswers) : [];
  return {
    data: {
      ...long,
      techNotes: long.techNotes || null,
      extraNotes: long.extraNotes || null,
      phone, whatsapp, email, deliverable, budgetBand, deadline,
      // The type can come from a link (/submit?category=...), so an unknown one is no reason to refuse a student
      category: Object.hasOwn(CATEGORY_LABELS, text(f.category)) ? text(f.category) : "unsure",
      branchAnswers: Object.fromEntries(answers.slice(0, 10).map(([k, v]) => [k.slice(0, 40), text(v).slice(0, 1_000)])),
    },
    files: files.map((x: { key: string; url: string; name?: unknown; size?: unknown }) => ({
      storageKey: x.key, fileUrl: x.url, fileName: text(x.name).slice(0, 200) || "file", sizeBytes: Number.isInteger(x.size) ? (x.size as number) : 0,
    })),
  };
}
