"use server";

import { db } from "@/lib/db";
import { requests, attachments, orders, products } from "@/lib/db/schema";
import { newCode, type CodeKind } from "@/lib/code";
import { or, eq, gte, and, inArray, sql } from "drizzle-orm";
import { after } from "next/server";
import { UTApi } from "uploadthing/server";
import { sendEmail, newRequestAlert, requestConfirmation } from "@/lib/email";
import { cleanDelivery, cleanLines, isUuid, type DeliveryErrors, type OrderItem } from "@/lib/order";
import { lookupPin } from "@/lib/pincode";
import { cleanRequest } from "@/lib/request";
import { getSettings } from "@/lib/settings";
import { isStamped, type StampedFile } from "@/lib/upload-sign";

// Saves a row under a new tracking code. `insert` returns nothing when that code is already taken.
async function withNewCode<T>(kind: CodeKind, insert: (code: string) => Promise<T[]>): Promise<T> {
  for (let i = 0; i < 5; i++) {
    const [row] = await insert(newCode(kind));
    if (row) return row;
  }
  throw new Error(`no free ${kind} code after 5 tries`);
}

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

    const { refCode, ...newRequest } = await withNewCode("PRJ", (code) =>
      db.insert(requests).values({ refCode: code, ...data }).onConflictDoNothing({ target: requests.refCode }).returning({ id: requests.id, refCode: requests.refCode }));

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

export type OrderResult =
  | { success: true; id: string; code: string; itemsTotal: number }
  | { success: false; error: string; errors?: DeliveryErrors };

// Checkout window, step 1: save the delivery details and the cart as an unpaid order, and give it its ID.
// `orderId` is set when the customer goes back and changes something: the same unpaid order is updated, so its ID stays.
// Payment is not connected yet. When it is: charge `itemsTotal` + delivery from this row, set the status only after the
// gateway confirms the payment on the server, and add to products.orderCount there.
export async function saveOrder(input: { orderId?: string; delivery: unknown; lines: unknown }): Promise<OrderResult> {
  const { data: delivery, errors } = cleanDelivery(input?.delivery);
  if (Object.keys(errors).length) return { success: false, error: "Please check the marked fields.", errors };
  const lines = cleanLines(input.lines);
  if (!lines.length) return { success: false, error: "Your cart is empty." };
  // The form warns about this too, but a fast click can beat its lookup. Service down (null) lets the order through.
  if ((await lookupPin(delivery.pincode)).valid === false) return { success: false, error: "Please check the marked fields.", errors: { pincode: "This PIN code doesn't exist. Please check it." } };
  try {
    if ((await getSettings()).isStoreUnderConstruction) return { success: false, error: "Ordering is not available right now. Please try again later." };

    // Names and prices come from the database, never from the browser
    const found = await db.select().from(products).where(inArray(products.id, lines.map((l) => l.id)));
    const items = lines.flatMap(({ id, qty }): OrderItem[] => {
      const p = found.find((x) => x.id === id);
      return p?.inStock ? [{ id, name: p.name, sku: p.sku, price: p.price, qty }] : [];
    });
    if (items.length < lines.length) return { success: false, error: "Something in your cart just went out of stock. Refresh the page to see what is left." };
    const itemsTotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const row = { ...delivery, items, itemsTotal };

    if (isUuid(input.orderId)) {
      const [same] = await db.update(orders).set({ ...row, updatedAt: new Date() })
        .where(and(eq(orders.id, input.orderId), eq(orders.status, "pending_payment")))
        .returning({ id: orders.id, code: orders.code });
      if (same) return { success: true, ...same, itemsTotal };
    }

    // ponytail: per phone number, so a script with made-up numbers gets past it. Add a captcha if junk orders show up.
    const recent = await db.$count(orders, and(eq(orders.phone, delivery.phone), gte(orders.createdAt, sql`now() - interval '1 hour'`)));
    if (recent >= 5) return { success: false, error: "Too many orders from this number. Please try again in an hour." };

    const made = await withNewCode("ORD", (code) =>
      db.insert(orders).values({ ...row, code }).onConflictDoNothing({ target: orders.code }).returning({ id: orders.id, code: orders.code }));
    return { success: true, ...made, itemsTotal };
  } catch (e) {
    console.error("saveOrder failed:", e);
    return { success: false, error: "We couldn't save your order. Please try again in a minute." };
  }
}
