import { createHmac, timingSafeEqual } from "node:crypto";

// A student's file gets our stamp when its upload finishes. Only a stamped file can be attached to a request or
// deleted from the form, so nobody can pass the id of someone else's file, a project photo or a store photo.
export type StampedFile = { key: string; url: string; stamp: string };

export const stampFile = (key: string, url: string) =>
  createHmac("sha256", process.env.JWT_SECRET!).update(`student-upload\n${key}\n${url}`).digest("hex");

export function isStamped(f: unknown): f is StampedFile {
  const { key, url, stamp } = (f ?? {}) as Partial<StampedFile>;
  if (typeof key !== "string" || typeof url !== "string" || typeof stamp !== "string" || !key) return false;
  const want = Buffer.from(stampFile(key, url)), got = Buffer.from(stamp);
  return want.length === got.length && timingSafeEqual(want, got);
}
