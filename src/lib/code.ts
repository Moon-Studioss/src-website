// Tracking codes. Check: node src/lib/order.check.ts
// SRC, then what it is, then 6 characters of its own: SRC-PRJ-7K2M9P is a project request, SRC-ORD-7K2M9P a store order.
// Projects sent before 2026-12-23 have a short SRC-7K2M, which must keep working.
export type CodeKind = "PRJ" | "ORD";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32, without I O 0 1, which people misread

/** About 1 billion codes per kind. The database refuses a repeat, and the caller then tries another. */
export const newCode = (kind: CodeKind) => `SRC-${kind}-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CHARS[b % 32]).join("")}`;

/** What a person typed, pasted or opened, as the part after "SRC-": "src ord 7k2m9p" → "ORD-7K2M9P", "SRC-7K2M" → "7K2M" */
export function codeTail(typed: string): string {
  let v = typed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (v.length > 4 && v.startsWith("SRC")) v = v.slice(3);
  return v.slice(0, 9).replace(/^(PRJ|ORD)(?=.)/, (kind) => (v.length > 4 ? `${kind}-` : kind));
}
