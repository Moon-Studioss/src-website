"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { toPaise } from "@/lib/order";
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
  delivery: { how: "phone" | "fixed" | "free"; fee: string; freeFrom: string }; // rupees, as typed
};

/** Returns a message only when something needs fixing. */
export async function saveAllSettings(input: SettingsInput): Promise<string | undefined> {
  await requireAdmin();
  const { newPassword, whatsappTemplate, autoDeleteTimer, overdueDeleteTimer } = input;
  if (newPassword && newPassword.length < 10) return "Use at least 10 characters for the new password.";
  // Both timers delete student requests, so a zero or a broken number must never get in
  if (![autoDeleteTimer, overdueDeleteTimer].every((n) => Number.isInteger(n) && n > 0)) return "Choose a time from the list.";

  const how = input.delivery?.how;
  if (!["phone", "fixed", "free"].includes(how)) return "Choose how delivery is charged.";
  const deliveryFee = how === "phone" ? null : toPaise(input.delivery.fee);
  if (deliveryFee === undefined) return "Enter the delivery price in rupees, like 60.";
  const freeDeliveryFrom = how === "free" ? toPaise(input.delivery.freeFrom) : null;
  if (freeDeliveryFrom === undefined || freeDeliveryFrom === 0) return "Enter the order amount from which delivery is free, like 999.";

  const { id } = await getSettings();
  await db.update(settings).set({
    isUnderConstruction: !!input.isUnderConstruction,
    isStoreUnderConstruction: !!input.isStoreUnderConstruction,
    autoDeleteTimer,
    overdueDeleteTimer,
    deliveryFee,
    freeDeliveryFrom,
    ...(whatsappTemplate && { whatsappTemplate }),
    ...(newPassword && { adminPassword: await hashPassword(newPassword) }),
  }).where(eq(settings.id, id));

  // Revalidate routes to immediately reflect changes
  revalidatePath("/", "layout");
  revalidatePath("/store");
  revalidatePath("/x9");
}
