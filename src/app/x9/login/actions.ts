"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { signInAdmin, signOutAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { clearTries, tooManyTries, WAIT_MINUTES } from "@/lib/login-limit";
import { checkPassword, hashPassword, isHashed } from "@/lib/password";
import { storedPassword } from "@/lib/settings";

// Vercel sets this header itself, so a visitor can't fake it there. IPv6: one home or server gets a whole block, so count the block.
async function visitor() {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
}

export async function adminLogin(formData: FormData): Promise<{ success: true } | { success: false; error: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "").slice(0, 200);

  const who = await visitor();
  if (await tooManyTries(who)) return { success: false, error: `Too many wrong tries. Wait ${WAIT_MINUTES} minutes and try again.` };

  const stored = await storedPassword();
  // Always checks the password, so the time it takes doesn't give away whether the email was right
  const passwordOk = await checkPassword(password, stored.value);
  if (!passwordOk || !process.env.ADMIN_EMAIL || email !== process.env.ADMIN_EMAIL.trim().toLowerCase()) return { success: false, error: "Invalid credentials" };

  if (!isHashed(stored.value)) await db.update(settings).set({ adminPassword: await hashPassword(password) }).where(eq(settings.id, stored.id));
  await clearTries(who);
  await signInAdmin();
  return { success: true };
}

export async function adminLogout() {
  await signOutAdmin();
}
