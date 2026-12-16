// ─── Reference code generator ────────────────────────────────────
// Format: SRC-XXXX where X is uppercase alphanumeric
// e.g. SRC-7K2M, SRC-A4BQ

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to avoid confusion

export function generateRefCode(): string {
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return `SRC-${code}`;
}

// ─── Urgency helpers ─────────────────────────────────────────────
export type UrgencyLevel = "overdue" | "critical" | "normal" | "comfortable";

export function getUrgency(deadlineStr: string): UrgencyLevel {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(deadlineStr);
  deadline.setHours(0, 0, 0, 0);
  const days = Math.floor((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (days < 0)   return "overdue";
  if (days <= 7)  return "critical";
  if (days <= 30) return "normal";
  return "comfortable";
}

export function getDaysLeft(deadlineStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(deadlineStr);
  deadline.setHours(0, 0, 0, 0);
  return Math.floor((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDaysLeft(deadlineStr: string): string {
  const days = getDaysLeft(deadlineStr);
  if (days < 0)  return `${Math.abs(days)} days overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days} days left`;
}

// ─── Status helpers ───────────────────────────────────────────────
export const STATUS_LABELS: Record<string, string> = {
  new:       "New",
  reviewing: "Reviewing",
  accepted:  "Accepted",
  in_progress: "In Progress",
  completed: "Completed",
  rejected:  "Rejected",
};

// ─── Request form: school (STEM) or college (ENG) ─────────────────
// Stored in requests.category. Older requests have a project type there (web, iot, ...): all from college students.
export type Side = "stem" | "eng";
export const LEVEL_LABELS: Record<Side, string> = { stem: "STEM", eng: "ENG" };
export const levelOf = (category: string): Side => (category === "stem" ? "stem" : "eng");

/** "What do you need?" boxes. The ticked ids are stored in requests.deliverable, joined by commas. */
export const NEEDS: Record<Side, Record<string, string>> = {
  stem: {
    model:   "Working model / prototype",
    chart:   "Chart / poster",
    report:  "Project report / file",
    explain: "Explanation for judges / viva",
    parts:   "Just the parts, I'll build it",
    idea:    "Help choosing an idea",
  },
  eng: {
    prototype: "Working prototype / hardware",
    software:  "Software / code",
    report:    "Project report / documentation",
    ppt:       "PPT for review",
    paper:     "Research paper",
    viva:      "Viva preparation",
    modify:    "Fix / modify an existing project",
  },
};
const OLD_NEEDS: Record<string, string> = { complete: "Complete project", demo: "Only a demo for review/viva", unsure: "Not sure" };
export const needsLabel = (category: string, deliverable: string) =>
  deliverable.split(",").map((id) => NEEDS[levelOf(category)][id] ?? OLD_NEEDS[id] ?? id).join(", ");

export const BUDGETS: Record<Side, Record<string, string>> = {
  stem: {
    "under-500": "Under ₹500",
    "500-1000":  "₹500 – ₹1,000",
    "1000-2000": "₹1,000 – ₹2,000",
    "2000-5000": "₹2,000 – ₹5,000",
    "5000-plus": "₹5,000+",
    "not-sure":  "Not sure yet",
  },
  eng: {
    "under-1500": "Under ₹1,500",
    "1500-3000":  "₹1,500 – ₹3,000",
    "3000-6000":  "₹3,000 – ₹6,000",
    "6000-10000": "₹6,000 – ₹10,000",
    "10000-plus": "₹10,000+",
    "not-sure":   "Not sure yet",
  },
};
export const BUDGET_LABELS: Record<string, string> = { ...BUDGETS.stem, ...BUDGETS.eng };

/** School classes a STEM student can pick. Kept in requests.branch_answers.class */
export const CLASSES = ["6", "7", "8", "9", "10", "11", "12"];

// ─── Store prices are stored in paise ────────────────────────────
export function formatPrice(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}
