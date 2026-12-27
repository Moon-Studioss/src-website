"use server";

import { requireAdmin } from "@/lib/auth";
import { isUuid, toPaise } from "@/lib/order";
import { inr } from "@/lib/store";
import { db } from "@/lib/db";
import { requests, attachments } from "@/lib/db/schema";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

// Every function here can be called by anyone who knows the address, so each one checks the login first.

export async function toggleStar(id: string, starred: boolean) {
  await requireAdmin();
  await db.update(requests)
    .set({ starred })
    .where(eq(requests.id, id));
  
  revalidatePath("/x9");
}

export async function updateStatus(id: string, status: string) {
  await requireAdmin();
  await db.update(requests)
    .set({ 
      status,
      rejectedAt: status === "rejected" ? new Date() : null,
    })
    .where(eq(requests.id, id));
  
  revalidatePath("/x9");
  revalidatePath(`/x9/${id}`);
}

export async function updateAdminNotes(id: string, notes: string) {
  await requireAdmin();
  await db.update(requests)
    .set({ adminNotes: notes })
    .where(eq(requests.id, id));
  
  revalidatePath(`/x9/${id}`);
}

/** Price and money received for a project, in rupees as typed. An empty price means it is not agreed yet. */
export async function saveMoney(id: string, price: string, paid: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (!isUuid(id) || typeof price !== "string" || typeof paid !== "string") return { error: "Could not save. Refresh the page and try again." };
  const priceQuoted = price.trim() ? toPaise(price) : null, amountPaid = paid.trim() ? toPaise(paid) : 0;
  if (priceQuoted === undefined) return { error: "Enter the price in rupees, like 2500." };
  if (amountPaid === undefined) return { error: "Enter the paid amount in rupees, like 1000." };
  if (amountPaid > (priceQuoted ?? 0)) return { error: priceQuoted === null ? "Enter the price first." : `Paid is more than the price (${inr(priceQuoted)}). Check both numbers.` };
  await db.update(requests).set({ priceQuoted, amountPaid }).where(eq(requests.id, id));
  revalidatePath("/x9");
  revalidatePath(`/x9/${id}`);
  return {};
}

export async function deleteRequest(id: string) {
  await requireAdmin();
  const filesToDelete = await db
    .select({ storageKey: attachments.storageKey })
    .from(attachments)
    .where(eq(attachments.requestId, id));

  if (filesToDelete.length > 0) {
    try {
      await utapi.deleteFiles(filesToDelete.map(f => f.storageKey));
    } catch (e) {
      console.error("Failed to delete files from UploadThing", e);
    }
  }

  await db.delete(requests).where(eq(requests.id, id));
  revalidatePath("/x9");
}

export async function deleteAllRejectedRequests() {
  await requireAdmin();
  const rejectedRequests = await db
    .select({ id: requests.id })
    .from(requests)
    .where(eq(requests.status, "rejected"));

  if (rejectedRequests.length === 0) return;

  const rejectedIds = rejectedRequests.map(r => r.id);

  const filesToDelete = await db
    .select({ storageKey: attachments.storageKey })
    .from(attachments)
    .where(inArray(attachments.requestId, rejectedIds));

  if (filesToDelete.length > 0) {
    try {
      await utapi.deleteFiles(filesToDelete.map(f => f.storageKey));
    } catch (e) {
      console.error("Failed to bulk delete files from UploadThing", e);
    }
  }

  await db.delete(requests).where(eq(requests.status, "rejected"));
  revalidatePath("/x9");
}

export async function deleteAllCompletedRequests() {
  await requireAdmin();
  // One with money still to collect stays, or nobody would remember the balance
  const settled = and(eq(requests.status, "completed"), lte(sql`coalesce(${requests.priceQuoted}, 0)`, requests.amountPaid));
  const completedRequests = await db
    .select({ id: requests.id })
    .from(requests)
    .where(settled);

  if (completedRequests.length === 0) return;

  const completedIds = completedRequests.map(r => r.id);

  const filesToDelete = await db
    .select({ storageKey: attachments.storageKey })
    .from(attachments)
    .where(inArray(attachments.requestId, completedIds));

  if (filesToDelete.length > 0) {
    try {
      await utapi.deleteFiles(filesToDelete.map(f => f.storageKey));
    } catch (e) {
      console.error("Failed to bulk delete files from UploadThing", e);
    }
  }

  await db.delete(requests).where(settled);
  revalidatePath("/x9");
}
