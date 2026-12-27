"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChartColumn, ChevronDown, Copy, MessageCircle, Phone, Printer, TriangleAlert } from "lucide-react";
import type { orders } from "@/lib/db/schema";
import { toPaise } from "@/lib/order";
import { inr, whatsappLink } from "@/lib/store";
import { cancel, confirm, markPaid, markShipped, moveTo, refunded, saveDelivery } from "./actions";

type Order = typeof orders.$inferSelect;
type Stock = Record<string, number | null>; // product id -> left now (null: not counted). Missing: product deleted

const STAGES: Record<string, { label: string; bg: string; fg: string }> = {
  cod_new: { label: "New COD", bg: "var(--ink)", fg: "#fff" },
  packing: { label: "To pack", bg: "var(--hi)", fg: "var(--ink)" },
  shipped: { label: "On the way", bg: "#3B82F6", fg: "#fff" },
  delivered: { label: "Delivered", bg: "var(--go)", fg: "#fff" },
  pending_payment: { label: "Unpaid", bg: "var(--paper)", fg: "var(--mute)" },
  cancelled: { label: "Cancelled", bg: "var(--paper-2)", fg: "var(--mute)" },
};
const TABS = ["all", ...Object.keys(STAGES)];

const when = (d: Date | string) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const field = "w-full h-11 px-3 text-sm border rounded-lg bg-white outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)]";
const main = "press h-11 px-5 rounded-lg bg-[var(--hi)] text-[var(--ink)] text-sm font-bold disabled:opacity-40";
const quiet = "press h-11 px-4 rounded-lg border text-sm font-semibold text-[var(--ink)] bg-white disabled:opacity-40 inline-flex items-center justify-center gap-2";
const refundDue = (o: Order) => o.status === "cancelled" && !!o.paidAt && !o.refundedAt;
const totalOf = (o: Order) => o.itemsTotal + (o.deliveryCost ?? 0);
const rule = { borderColor: "var(--rule)" };

export function OrdersClient({ orders, stock, startTab, startFind }: { orders: Order[]; stock: Stock; startTab: string; startFind: string }) {
  const [tab, setTab] = useState(TABS.includes(startTab) ? startTab : "all");
  const [q, setQ] = useState(startFind);
  const [openId, setOpenId] = useState<string | null>(orders.find((o) => o.code === startFind)?.id ?? null);

  const find = q.trim().toLowerCase();
  const shown = orders.filter((o) => (tab === "all" || o.status === tab) && (!find || [o.code, o.name, o.phone, o.email, o.paymentId, o.trackingNo].join(" ").toLowerCase().includes(find)));

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">Orders</h1>
          <p className="text-sm text-[var(--mute)] mt-0.5">Stock goes down when an order is paid, or when you confirm a cash on delivery order.</p>
        </div>
        <Link href="/x9/orders/sales" className={`${quiet} shrink-0`} style={rule}><ChartColumn size={16} aria-hidden /> Sales</Link>
      </div>

      <div className="flex overflow-x-auto gap-2 pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
        {TABS.map((id) => (
          <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id}
            className={`press whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold border flex items-center gap-2 ${tab === id ? "bg-[var(--hi)] text-[var(--ink)] border-[var(--hi)]" : "bg-white text-[var(--mute)] border-gray-200 hover:border-[var(--hi)] hover:text-[var(--ink)]"}`}>
            {STAGES[id]?.label ?? "All"}
            <span className={`min-w-[22px] text-center px-1.5 py-1 rounded-md text-xs font-bold leading-none tabular-nums ${tab === id ? "bg-white" : "bg-gray-100"}`}>{id === "all" ? orders.length : orders.filter((o) => o.status === id).length}</span>
          </button>
        ))}
      </div>

      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" placeholder="Search by order ID, name or phone"
        className="w-full sm:max-w-md px-4 py-2.5 border-2 border-[var(--ink)] rounded-lg text-sm outline-none focus:ring-4 focus:ring-[var(--hi-soft)] bg-white" />

      {shown.length === 0 ? (
        <p className="p-8 text-center text-[var(--mute)] text-sm bg-white border rounded-xl" style={rule}>{orders.length === 0 ? "No orders yet." : "No orders match."}</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((o) => {
            const open = openId === o.id, stage = STAGES[o.status], short = o.status === "packing" && o.items.some((i) => i.short);
            return (
              <li key={o.id} className="bg-white border rounded-xl" style={rule}>
                <button onClick={() => setOpenId(open ? null : o.id)} aria-expanded={open} className="w-full text-left p-4 flex items-start gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--ink)] bg-[var(--hi-soft)] px-2 py-0.5 rounded-md">{o.code}</span>
                      <span className="text-xs font-semibold border px-2 py-0.5 rounded-md" style={{ background: stage?.bg, color: stage?.fg, borderColor: "var(--rule)" }}>{stage?.label ?? o.status}</span>
                      {o.paymentMethod === "cod" && o.status !== "cod_new" && <span className="text-xs font-semibold text-[var(--mute)]">COD</span>}
                      {refundDue(o) && <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B42318]"><TriangleAlert size={13} aria-hidden /> Refund pending</span>}
                      {short && <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B42318]"><TriangleAlert size={13} aria-hidden /> Not enough stock</span>}
                    </span>
                    <span className="mt-1.5 block font-bold text-[var(--ink)] break-words">{o.name}</span>
                    <span className="block text-sm text-[var(--mute)] truncate">{o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-bold text-[var(--ink)] tabular-nums">{inr(totalOf(o))}</span>
                    <span className="block text-xs text-[var(--mute)] mt-0.5">{when(o.createdAt)}</span>
                    <ChevronDown size={18} aria-hidden className={`ml-auto mt-1 text-[var(--mute)] transition-transform ${open ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {open && <Details key={o.status} o={o} stock={stock} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// key={status} above: after a move this starts fresh, so no half-filled form or old message stays
function Details({ o, stock }: { o: Order; stock: Stock }) {
  const [busy, start] = useTransition();
  const [problem, setProblem] = useState("");
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pay, setPay] = useState("");
  const [delivery, setDelivery] = useState(o.deliveryCost === null ? "" : String(o.deliveryCost / 100));
  const [courier, setCourier] = useState(o.courier ?? "");
  const [trackingNo, setTrackingNo] = useState(o.trackingNo ?? "");

  const run = (change: () => Promise<{ error?: string }>) => {
    setProblem("");
    start(async () => {
      const { error } = await change().catch(() => ({ error: "Could not save. Refresh the page and try again." }));
      if (error) setProblem(error);
    });
  };

  const address = [o.street, o.landmark, o.city, `${o.state} ${o.pincode}`].filter(Boolean).join(", ");
  const copy = async () => { try { await navigator.clipboard.writeText(`${o.name}\n${address}\nPhone: ${o.phone}`); setCopied(true); } catch {} };
  const paid = !!o.paidAt, cod = o.paymentMethod === "cod";
  const took = o.items.some((i) => i.taken !== undefined); // its items are off the stock

  // One line per item: before the stock moves what is left now, after it what the order did to the stock
  const note = (i: Order["items"][number]) => {
    if (i.short) return { bad: true, text: i.taken ? `Only ${i.taken} in stock at that time. ${i.short} more needed` : `None in stock at that time. ${i.short} needed` };
    const left = stock[i.id];
    if (left === undefined) return { bad: !took, text: "Product deleted from the store" };
    if (left === null) return { bad: false, text: "Quantity not counted" };
    return { bad: !took && o.status !== "cancelled" && left < i.qty, text: `${left} left in stock` };
  };

  const deliveryField = (
    <label className="w-32 shrink-0 text-xs font-semibold text-[var(--mute)]">Delivery cost (₹)
      <input value={delivery} onChange={(e) => setDelivery(e.target.value)} inputMode="decimal" maxLength={9} autoComplete="off" placeholder="0 = free" className={`${field} mt-1 font-normal text-[var(--ink)]`} style={rule} />
    </label>
  );

  return (
    <div className="border-t px-4 pb-4 pt-4 space-y-5" style={rule}>
      <div className="grid gap-5 md:grid-cols-2">
        <section>
          <h2 className="text-xs font-semibold text-[var(--mute)] mb-2">Items</h2>
          <ul className="space-y-2.5 text-sm">
            {o.items.map((i) => { const n = note(i); return (
              <li key={i.id} className="flex justify-between gap-4">
                <span className="min-w-0"><span className="font-semibold text-[var(--ink)]">{i.name} × {i.qty}</span>{i.sku && <span className="block text-xs text-[var(--mute)]">{i.sku}</span>}
                  <span className={`block text-xs ${n.bad ? "font-bold text-[#B42318]" : "text-[var(--mute)]"}`}>{n.text}</span></span>
                <span className="shrink-0 tabular-nums">{inr(i.price * i.qty)}</span>
              </li>
            ); })}
            <li className="flex justify-between border-t pt-2 font-bold text-[var(--ink)]" style={rule}><span>Items total</span><span className="tabular-nums">{inr(o.itemsTotal)}</span></li>
            <li className="flex justify-between text-[var(--mute)]"><span>Delivery</span><span className="tabular-nums">{o.deliveryCost === null ? "Not added yet" : o.deliveryCost === 0 ? "Free" : inr(o.deliveryCost)}</span></li>
            {o.deliveryCost !== null && <li className="flex justify-between font-bold text-[var(--ink)]"><span>{!cod ? "Total" : paid ? "Cash received" : "Cash to collect"}</span><span className="tabular-nums">{inr(totalOf(o))}</span></li>}
          </ul>
        </section>
        <section className="text-sm">
          <h2 className="text-xs font-semibold text-[var(--mute)] mb-2">Deliver to</h2>
          <p className="font-semibold text-[var(--ink)] break-words">{o.name}</p>
          <p className="text-[var(--ink)] break-words">{address}</p>
          <p className="mt-1 text-[var(--mute)] break-words">{o.phone} · {o.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`tel:+91${o.phone}`} className={quiet} style={rule}><Phone size={15} aria-hidden /> Call</a>
            <a href={whatsappLink(`91${o.phone}`, `Hi ${o.name}, this is about your order ${o.code}.`)} target="_blank" rel="noopener noreferrer" className={quiet} style={rule}><MessageCircle size={15} aria-hidden /> WhatsApp</a>
            <button onClick={copy} className={quiet} style={rule}><Copy size={15} aria-hidden /> <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span></button>
            {["packing", "shipped"].includes(o.status) && <Link href={`/x9/orders/slip/${o.id}`} className={quiet} style={rule}><Printer size={15} aria-hidden /> Packing slip</Link>}
          </div>
          {paid && <p className="mt-3 text-[var(--mute)] break-words">{cod ? "Cash received" : "Paid"} {when(o.paidAt!)}{o.paymentId && <> · <span className="font-mono">{o.paymentId}</span></>}</p>}
          {o.refundedAt && <p className="mt-1 text-[var(--mute)]">Refunded {when(o.refundedAt)}</p>}
          {(o.courier || o.trackingNo) && <p className="mt-1 text-[var(--mute)] break-words">Courier: {[o.courier, o.trackingNo].filter(Boolean).join(" · ")}</p>}
        </section>
      </div>

      {problem && <p role="alert" className="text-sm font-semibold text-[#B42318]">{problem}</p>}

      {asking ? (
        <div className="rounded-lg bg-[var(--paper-2)] p-4">
          <p className="text-sm font-semibold text-[var(--ink)]">Cancel {o.code}?</p>
          <p className="mt-1 text-sm text-[var(--mute)]">{took ? "The items go back to stock. " : "The stock doesn't change. "}{paid ? "The customer has paid, so send the money back yourself. It stays marked “Refund pending” until you do." : "No money was received, so there is nothing to refund."}</p>
          <div className="mt-3 flex gap-2">
            <button disabled={busy} onClick={() => run(() => cancel(o.id))} className="press h-11 px-4 rounded-lg bg-[#B42318] text-white text-sm font-bold disabled:opacity-40">{busy ? "Cancelling…" : "Cancel order"}</button>
            <button disabled={busy} onClick={() => setAsking(false)} className={quiet} style={rule}>Keep it</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          {o.status === "pending_payment" && (
            <form className="flex flex-wrap items-end gap-2 w-full sm:w-auto" onSubmit={(e) => { e.preventDefault(); run(() => markPaid(o.id, pay, o.itemsTotal)); }}>
              <label className="flex-1 min-w-[220px] text-xs font-semibold text-[var(--mute)]">Payment ID or UPI reference
                <input value={pay} onChange={(e) => setPay(e.target.value)} maxLength={100} autoComplete="off" className={`${field} mt-1 font-normal text-[var(--ink)]`} style={rule} />
              </label>
              <button disabled={busy || pay.trim().length < 4} className={main}>{busy ? "Saving…" : "Mark as paid"}</button>
            </form>
          )}
          {o.status === "cod_new" && (
            <form className="w-full sm:w-auto sm:mr-1" onSubmit={(e) => { e.preventDefault(); run(() => confirm(o.id, delivery)); }}>
              <p className="mb-2 text-sm text-[var(--mute)]">{o.deliveryCost === null ? "Call the customer first: confirm the order and agree on the delivery cost." : "Call the customer first to confirm the order. They already saw this delivery cost at checkout."}</p>
              <div className="flex items-end gap-2">
                {deliveryField}
                <button disabled={busy || !delivery.trim()} className={main}>{busy ? "Saving…" : "Confirm order"}</button>
              </div>
            </form>
          )}
          {refundDue(o) && <button disabled={busy} onClick={() => run(() => refunded(o.id))} className={main}>{busy ? "Saving…" : `I sent back ${inr(totalOf(o))}`}</button>}
          {o.status === "packing" && (
            <form className="flex items-end gap-2 w-full" onSubmit={(e) => { e.preventDefault(); run(() => saveDelivery(o.id, delivery)); }}>
              {deliveryField}
              <button disabled={busy || !delivery.trim() || toPaise(delivery) === o.deliveryCost} className={quiet} style={rule}>{busy ? "Saving…" : "Save delivery cost"}</button>
            </form>
          )}
          {o.status === "packing" && (
            <form className="flex flex-wrap items-end gap-2 w-full sm:w-auto" onSubmit={(e) => { e.preventDefault(); run(() => markShipped(o.id, courier, trackingNo)); }}>
              <label className="flex-1 min-w-[140px] text-xs font-semibold text-[var(--mute)]">Courier
                <input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={60} className={`${field} mt-1 font-normal text-[var(--ink)]`} style={rule} />
              </label>
              <label className="flex-1 min-w-[140px] text-xs font-semibold text-[var(--mute)]">Tracking number
                <input value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} maxLength={60} autoComplete="off" className={`${field} mt-1 font-normal text-[var(--ink)]`} style={rule} />
              </label>
              <button disabled={busy} className={main}>{busy ? "Saving…" : "Mark as sent"}</button>
            </form>
          )}
          {o.status === "shipped" && <button disabled={busy} onClick={() => run(() => moveTo(o.id, "delivered"))} className={main}>{busy ? "Saving…" : cod ? `Delivered, ${inr(totalOf(o))} received` : "Mark as delivered"}</button>}
          {o.status === "shipped" && <button disabled={busy} onClick={() => run(() => moveTo(o.id, "packing"))} className={quiet} style={rule}>Back to packing</button>}
          {o.status === "delivered" && <button disabled={busy} onClick={() => run(() => moveTo(o.id, "shipped"))} className={quiet} style={rule}>Not delivered yet</button>}
          {["pending_payment", "cod_new", "packing", "shipped"].includes(o.status) && <button disabled={busy} onClick={() => setAsking(true)} className="press h-11 px-3 text-sm font-semibold text-[#B42318] disabled:opacity-40">Cancel order</button>}
        </div>
      )}
    </div>
  );
}
