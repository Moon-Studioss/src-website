"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/order";
import { cancelOrder, confirmCod, markRefunded, moveOrder, payOrder, type Done } from "@/lib/orders";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

// Every function here can be called by anyone who knows the address, so each one checks the login first.
async function run(id: string, change: () => Promise<Done>): Promise<Done> {
  await requireAdmin();
  if (!isUuid(id)) return { error: "Order not found." };
  try {
    const done = await change();
    revalidatePath("/", "layout"); // stock shows in the shop, in Admin > Store and here
    return done;
  } catch (e) {
    console.error("order change failed:", e);
    return { error: "Could not save. Check your internet and try again." };
  }
}

export async function markPaid(id: string, paymentId: string, itemsTotal: number): Promise<Done> {
  const ref = clean(paymentId, 100);
  return run(id, async () => (ref.length < 4 ? { error: "Enter the payment ID or UPI reference." } : payOrder(id, ref, itemsTotal)));
}

export async function markShipped(id: string, courier: string, trackingNo: string): Promise<Done> {
  return run(id, () => moveOrder(id, "shipped", { courier: clean(courier, 60), trackingNo: clean(trackingNo, 60) }));
}

export async function moveTo(id: string, status: "packing" | "shipped" | "delivered"): Promise<Done> {
  return run(id, () => moveOrder(id, status));
}

export async function confirm(id: string): Promise<Done> {
  return run(id, () => confirmCod(id));
}

export async function refunded(id: string): Promise<Done> {
  return run(id, () => markRefunded(id));
}

export async function cancel(id: string): Promise<Done> {
  return run(id, () => cancelOrder(id));
}
