"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { hashPassword } from "@/lib/password";
import { getSettings } from "@/lib/settings";

// Every function here can be called by anyone who knows the address, so each one checks the login first.

export async function loadSettings() {
  await requireAdmin();
  return getSettings();
}

type SettingsInput = {
  newPassword?: string;
  isUnderConstruction: boolean;
  isStoreUnderConstruction: boolean;
  autoDeleteTimer: number;
  overdueDeleteTimer: number;
  whatsappTemplate?: string;
};

/** Returns a message only when something needs fixing. */
export async function saveAllSettings(input: SettingsInput): Promise<string | undefined> {
  await requireAdmin();
  const { newPassword, whatsappTemplate, autoDeleteTimer, overdueDeleteTimer } = input;
  if (newPassword && newPassword.length < 10) return "Use at least 10 characters for the new password.";
  // Both timers delete student requests, so a zero or a broken number must never get in
  if (![autoDeleteTimer, overdueDeleteTimer].every((n) => Number.isInteger(n) && n > 0)) return "Choose a time from the list.";

  const { id } = await getSettings();
  await db.update(settings).set({
    isUnderConstruction: !!input.isUnderConstruction,
    isStoreUnderConstruction: !!input.isStoreUnderConstruction,
    autoDeleteTimer,
    overdueDeleteTimer,
    ...(whatsappTemplate && { whatsappTemplate }),
    ...(newPassword && { adminPassword: await hashPassword(newPassword) }),
  }).where(eq(settings.id, id));

  // Revalidate routes to immediately reflect changes
  revalidatePath("/", "layout");
  revalidatePath("/store");
  revalidatePath("/x9");
}
