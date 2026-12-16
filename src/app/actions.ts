"use server";

import { db } from "@/lib/db";
import { requests, attachments, products } from "@/lib/db/schema";
import { generateRefCode } from "@/lib/utils/helpers";
import { or, eq, gte, and, inArray, sql } from "drizzle-orm";
import { after } from "next/server";
import { UTApi } from "uploadthing/server";
import { sendEmail, newRequestAlert, requestConfirmation } from "@/lib/email";
import { cleanRequest } from "@/lib/request";
import { isStamped, type StampedFile } from "@/lib/upload-sign";

export type SubmitResult =
  | { success: true; refCode: string }
  | { success: false; error: string };

export async function submitProjectRequest(input: unknown): Promise<SubmitResult> {
  const checked = cleanRequest(input);
  if ("error" in checked) return { success: false, error: checked.error! };
  const { data, files } = checked;
  try {
    // ── 4-month cooldown check ──────────────────────────────────────
    const fourMonthsAgo = new Date();
    fourMonthsAgo.setMonth(fourMonthsAgo.getMonth() - 4);

    const existing = await db
      .select({ id: requests.id, createdAt: requests.createdAt })
      .from(requests)
      .where(
        and(
          // No email (allowed for STEM) must not match everyone else who left it empty
          data.email ? or(eq(requests.phone, data.phone), eq(requests.email, data.email)) : eq(requests.phone, data.phone),
          gte(requests.createdAt, fourMonthsAgo)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      const submittedAt = new Date(existing[0].createdAt);
      const canResubmitAt = new Date(submittedAt);
      canResubmitAt.setMonth(canResubmitAt.getMonth() + 4);
      const canResubmitStr = canResubmitAt.toLocaleDateString("en-GB", {
        day: "numeric", month: "long", year: "numeric"
      });
      return {
        success: false,
        error: `You have already submitted a project request recently. You can submit again after ${canResubmitStr}.`,
      };
    }
    // ───────────────────────────────────────────────────────────────

    const refCode = generateRefCode();

    const [newRequest] = await db.insert(requests).values({ refCode, ...data }).returning({ id: requests.id });

    if (files.length) await db.insert(attachments).values(files.map((file) => ({ requestId: newRequest.id, ...file })));

    // ── Emails (Resend): alert to the owner + confirmation to the student.
    // Sent after the response so the student never waits on email.
    after(() =>
      Promise.all([
        sendEmail({ to: process.env.OWNER_EMAIL ?? "", ...newRequestAlert({ ...data, refCode }) }),
        sendEmail({ to: data.email, ...requestConfirmation({ refCode, studentName: data.studentName, title: data.title }) }),
      ])
    );

    return { success: true, refCode };
  } catch (error) {
    // The reason stays in our log: a database error names tables and columns, and repeats what the student typed
    console.error("Submission failed:", error);
    return { success: false, error: "We couldn't save your request. Please try again in a minute." };
  }
}

// Student pressed the cross on a file they just uploaded: delete it from storage.
// Only a file with our stamp (lib/upload-sign.ts) that no request has claimed yet can go, so this can't be used
// to wipe project photos, store photos or a submitted attachment.
export async function discardUpload(file: StampedFile): Promise<void> {
  if (!isStamped(file)) return;
  try {
    const [claimed] = await db.select({ id: attachments.id }).from(attachments).where(eq(attachments.storageKey, file.key)).limit(1);
    if (claimed) return;
    await new UTApi().deleteFiles(file.key);
  } catch (e) {
    console.error("discardUpload failed:", e);
  }
}

// A cart was sent to WhatsApp: +1 order for each product in it. Feeds "Popular right now" (popularProducts in lib/store.ts).
// ponytail: public and not rate limited, so someone could inflate a count; it only changes what is shown first. Count confirmed orders in the admin if it gets abused.
export async function recordOrder(productIds: string[]): Promise<void> {
  if (!Array.isArray(productIds)) return;
  const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const ids = [...new Set(productIds)].filter((id) => typeof id === "string" && uuid.test(id)).slice(0, 100);
  if (!ids.length) return;
  try {
    await db.update(products).set({ orderCount: sql`${products.orderCount} + 1` }).where(inArray(products.id, ids));
  } catch (e) {
    console.error("recordOrder failed:", e); // never in the way of the order itself
  }
}
