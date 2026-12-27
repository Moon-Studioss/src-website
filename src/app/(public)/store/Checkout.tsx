"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Banknote, Check, CircleCheck, Copy, CreditCard, Hammer, X } from "lucide-react";
import { placeCodOrder, saveOrder } from "@/app/actions";
import { cleanDelivery, deliveryFor, type Delivery, type DeliveryErrors } from "@/lib/order";
import { inr } from "@/lib/store";
import { useStore } from "./StoreContext";

const input = "w-full h-11 rounded-xl border bg-white px-3 text-base md:text-[15px] text-[var(--ink)] outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)]";

type Placed = { id: string; code: string; itemsTotal: number; deliveryCost: number | null };
type FieldProps = { k: keyof Delivery; label: string; hint?: string; wide?: string } & React.InputHTMLAttributes<HTMLInputElement>;

// Checkout window over the current page: delivery details, then payment. No login, so the order ID is what the customer keeps.
// A native modal <dialog>: the browser keeps the keyboard focus inside, closes on Escape and blocks the page behind.
export function Checkout({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lines, total, details, setDetails, emptyCart, ordersClosed, delivery } = useStore();
  const box = useRef<HTMLDialogElement>(null);
  const [errors, setErrors] = useState<DeliveryErrors>({});
  const [problem, setProblem] = useState("");
  const [order, setOrder] = useState<Placed | null>(null); // kept after closing, so coming back edits the same order
  const [paying, setPaying] = useState(false);
  const [way, setWay] = useState<"cod" | "online">("cod");
  const [placed, setPlaced] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, startSaving] = useTransition();
  const latest = useRef(details);
  useEffect(() => { latest.current = details; }, [details]);

  useEffect(() => {
    const el = box.current;
    if (open && !el?.open) el?.showModal();
    if (!open && el?.open) el.close();
  }, [open]);

  const change = (k: keyof Delivery, v: string) => {
    setDetails({ ...details, [k]: v });
    setErrors((e) => ({ ...e, [k]: undefined }));
    setProblem("");
    if (k === "pincode" && /^[1-9]\d{5}$/.test(v)) findPlace(v);
  };

  // India Post knows the district and state of a PIN. If the lookup is down, they are simply typed by hand.
  const findPlace = async (pin: string) => {
    const r = await fetch(`/api/pincode?pin=${pin}`).then((x) => x.json()).catch(() => null);
    if (latest.current.pincode !== pin) return; // typed on meanwhile
    if (r?.valid === false) setErrors((e) => ({ ...e, pincode: "This PIN code doesn't exist. Please check it." }));
    if (r?.valid) {
      setDetails({ ...latest.current, city: r.city, state: r.state });
      setErrors((e) => ({ ...e, city: undefined, state: undefined }));
    }
  };

  const showErrors = (bad: DeliveryErrors) => {
    setErrors(bad);
    // the topmost one on screen, whatever order the checks ran in
    [...(box.current?.querySelectorAll("input") ?? [])].find((el) => bad[el.name as keyof Delivery])?.focus();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = cleanDelivery(details).errors;
    if (Object.keys(bad).length) return showErrors(bad);
    setProblem("");
    startSaving(async () => {
      const r = await saveOrder({ orderId: order?.id, delivery: details, lines: lines.map((l) => ({ id: l.product.id, qty: l.qty })) })
        .catch(() => ({ success: false as const, error: "No connection. Check your internet and try again.", errors: undefined }));
      if (!r.success) { setProblem(r.error); if (r.errors) showErrors(r.errors); return; }
      setOrder(r);
      setPaying(true);
      setCopied(false);
      box.current?.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
    });
  };

  const placeCod = () => {
    setProblem("");
    startSaving(async () => {
      const { error } = await placeCodOrder(order!.id, order!.itemsTotal).catch(() => ({ error: "No connection. Check your internet and try again." }));
      if (error) { setProblem(error); return; }
      setPlaced(true);
      emptyCart();
      box.current?.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
    });
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(order!.code); setCopied(true); } catch {}
  };

  const field = ({ k, label, hint, wide = "", ...rest }: FieldProps) => (
    <div key={k} className={wide.startsWith("col-") ? wide : `col-span-2 ${wide}`}>
      <label htmlFor={`co-${k}`} className="mb-1 block text-sm font-semibold text-[var(--ink)]">{label}</label>
      <input id={`co-${k}`} name={k} value={details[k]} onChange={(e) => change(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] || hint ? `co-${k}-note` : undefined}
        className={`${input} ${errors[k] ? "border-[#B42318]" : "border-[var(--rule)]"}`} {...rest} />
      {(errors[k] || hint) && <p id={`co-${k}-note`} className={`mt-1 text-[13px] ${errors[k] ? "font-medium text-[#B42318]" : "text-[var(--mute)]"}`}>{errors[k] ?? hint}</p>}
    </div>
  );

  const { deliveryFee, freeDeliveryFrom } = delivery;
  const cost = deliveryFor(delivery, total);
  // The offer, shown only in this window
  const offer = deliveryFee && freeDeliveryFrom !== null && !placed && (
    <p className="rounded-xl bg-[var(--hi-soft)] px-3.5 py-2.5 text-sm font-medium leading-snug">
      {cost === 0 ? `Free delivery: your order is ${inr(freeDeliveryFrom)} or more.` : `Add ${inr(freeDeliveryFrom - total)} more to get free delivery. It is free on orders of ${inr(freeDeliveryFrom)} or more.`}
    </p>
  );
  const step2 = paying && order;
  const who = cleanDelivery(details).data;
  const done = () => {
    setPaying(false);
    setProblem("");
    if (placed) { setPlaced(false); setOrder(null); } // the next cart is a new order
    onClose();
  };

  return (
    <dialog
      ref={box}
      aria-labelledby="co-title"
      onClose={done}
      onMouseDown={(e) => { if (e.target === box.current) done(); }} // the dim area around the window
      className="checkout m-0 mt-auto w-full max-w-none max-h-[92dvh] rounded-t-3xl md:m-auto md:max-w-xl md:max-h-[88dvh] md:rounded-3xl bg-white p-0 text-[var(--ink)] shadow-2xl"
    >
      <div className="flex max-h-[92dvh] md:max-h-[88dvh] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--rule)] px-5 md:px-7 py-4">
          <div>
            {!placed && <p className="text-[13px] font-semibold text-[var(--mute)]">Step {step2 ? 2 : 1} of 2</p>}
            <h2 id="co-title" className="font-display text-2xl font-extrabold">{placed ? "Order placed" : step2 ? "Payment" : "Delivery details"}</h2>
          </div>
          <button type="button" onClick={done} aria-label="Close checkout" className="press -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-[var(--paper-2)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"><X size={20} /></button>
        </div>

        {!step2 ? (
          <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div data-scroll className="grid grid-cols-2 gap-x-3 gap-y-4 overflow-y-auto px-5 md:px-7 py-5">
              {field({ k: "name", label: "Full name", autoComplete: "name" })}
              {field({ k: "phone", label: "Mobile number", hint: "The courier calls this number.", wide: "md:col-span-1", type: "tel", inputMode: "tel", autoComplete: "tel-national" })}
              {field({ k: "email", label: "Email", wide: "md:col-span-1", type: "email", inputMode: "email", autoComplete: "email" })}
              {field({ k: "street", label: "House no., building, street", autoComplete: "street-address" })}
              {field({ k: "landmark", label: "Landmark (optional)", wide: "md:col-span-1", autoComplete: "off" })}
              {field({ k: "pincode", label: "PIN code", hint: "Fills in the city and state.", wide: "md:col-span-1", inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 })}
              {field({ k: "city", label: "City or district", wide: "col-span-1", autoComplete: "address-level2" })}
              {field({ k: "state", label: "State", wide: "col-span-1", autoComplete: "address-level1" })}
            </div>
            <div className="border-t border-[var(--rule)] px-5 md:px-7 pt-4" style={{ paddingBottom: "max(18px, env(safe-area-inset-bottom))" }}>
              {(problem || ordersClosed) && <p role="alert" className="mb-3 text-sm font-semibold text-[#B42318]">{problem || "Ordering is not available right now. Please try again later."}</p>}
              {offer && <div className="mb-3">{offer}</div>}
              <div className="flex items-center justify-between gap-4">
                <p className="leading-tight"><span className="block text-[13px] text-[var(--mute)]">{cost === null ? "Items total" : cost === 0 ? "Free delivery" : `Incl. ${inr(cost)} delivery`}</span><span className="font-display text-2xl font-extrabold tabular">{inr(total + (cost ?? 0))}</span></p>
                <button disabled={saving || ordersClosed || lines.length === 0} className="press h-12 rounded-full bg-[var(--hi)] px-6 md:px-8 font-bold hover:bg-[#FFC81F] disabled:cursor-not-allowed disabled:opacity-50 outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]/30">{saving ? "Saving…" : <>Continue<span className="max-[430px]:hidden"> to payment</span></>}</button>
              </div>
            </div>
          </form>
        ) : (
          <div data-scroll className="overflow-y-auto px-5 md:px-7 pt-5" style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom))" }}>
            <div className="rounded-2xl border-2 border-dashed border-[var(--ink)]/25 px-4 py-3">
              <p className="text-[13px] font-semibold text-[var(--mute)]">Your order ID</p>
              <div className="flex items-center justify-between gap-2">
                <p className="mono text-[19px] min-[375px]:text-xl md:text-2xl font-bold whitespace-nowrap">{order.code}</p>
                <button type="button" onClick={copy} className="press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-[var(--paper-2)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]">
                  {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}<span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <Link href={`/status/${order.code}`} onClick={done} className="inline-block py-1 text-sm font-semibold underline underline-offset-4">Track this order</Link>
            </div>

            {placed ? (
              <div className="mt-5">
                <p className="flex items-start gap-3 text-[15px] leading-snug"><CircleCheck size={22} className="shrink-0 text-[var(--go)]" aria-hidden /><span>We will call {who.phone} to confirm your order{order.deliveryCost === null && " and tell you the delivery cost"}. You pay in cash when the parcel comes.</span></p>
                <p className="mt-4 flex items-baseline justify-between border-t border-[var(--rule)] pt-3 font-semibold"><span>{order.deliveryCost === null ? "Items total" : "Cash to pay"}</span><span className="font-display text-2xl font-extrabold tabular">{inr(order.itemsTotal + (order.deliveryCost ?? 0))}</span></p>
                <button type="button" onClick={done} className="press mt-5 h-12 w-full rounded-full bg-[var(--hi)] font-bold hover:bg-[#FFC81F] outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]/30">Continue shopping</button>
              </div>
            ) : (<>
              <ul className="mt-5 space-y-1.5 text-[15px]">
                {lines.map(({ product, qty }) => (
                  <li key={product.id} className="flex justify-between gap-4"><span className="min-w-0">{product.name} <span className="text-[var(--mute)]">× {qty}</span></span><span className="shrink-0 tabular">{inr(product.price * qty)}</span></li>
                ))}
                <li className="flex justify-between gap-4 text-[var(--mute)]"><span>Delivery</span><span className="tabular">{order.deliveryCost === null ? "Not added yet" : order.deliveryCost === 0 ? "Free" : inr(order.deliveryCost)}</span></li>
                <li className="flex items-baseline justify-between gap-4 border-t border-[var(--rule)] pt-2 font-semibold"><span>{order.deliveryCost === null ? "Items total" : "Total"}</span><span className="font-display text-2xl font-extrabold tabular">{inr(order.itemsTotal + (order.deliveryCost ?? 0))}</span></li>
              </ul>
              {offer && <div className="mt-3">{offer}</div>}

              <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl bg-[var(--paper)] px-4 py-3 text-[15px] leading-snug">
                <p className="min-w-0 break-words"><span className="font-semibold">{who.name}</span>, {who.phone}<br />{[who.street, who.landmark, who.city, `${who.state} ${who.pincode}`].filter(Boolean).join(", ")}</p>
                <button type="button" onClick={() => { setPaying(false); setProblem(""); }} className="shrink-0 py-1 text-sm font-semibold underline underline-offset-4">Edit</button>
              </div>

              <fieldset className="mt-5">
                <legend className="mb-2 text-sm font-semibold">How do you want to pay?</legend>
                <div className="grid grid-cols-2 gap-3">
                  {([["cod", "Cash on delivery", Banknote], ["online", "Pay online", CreditCard]] as const).map(([id, label, Icon]) => (
                    <label key={id} className="press flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border-2 border-[var(--rule)] px-3 py-2 text-[15px] font-semibold leading-tight has-checked:border-[var(--ink)] has-checked:bg-[var(--hi-soft)] has-focus-visible:ring-4 has-focus-visible:ring-[var(--ink)]/30">
                      <input type="radio" name="pay-way" value={id} checked={way === id} onChange={() => { setWay(id); setProblem(""); }} className="sr-only" />
                      <Icon size={20} className="shrink-0" aria-hidden /> {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {way === "cod" ? (
                <div className="mt-4">
                  <p className="text-[15px] leading-snug text-[var(--mute)]">We call you to confirm the order{order.deliveryCost === null && " and the delivery cost"}. You pay when the parcel comes.</p>
                  {(problem || ordersClosed) && <p role="alert" className="mt-3 text-sm font-semibold text-[#B42318]">{problem || "Ordering is not available right now. Please try again later."}</p>}
                  <button type="button" onClick={placeCod} disabled={saving || ordersClosed} className="press mt-4 h-12 w-full rounded-full bg-[var(--hi)] font-bold hover:bg-[#FFC81F] disabled:cursor-not-allowed disabled:opacity-50 outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]/30">{saving ? "Placing…" : "Place order"}</button>
                </div>
              ) : (
                /* ONLINE PAYMENT: the gateway button goes here. See payOrder in lib/orders.ts for what the server has to check. */
                <div className="mt-4 rounded-2xl bg-[var(--hi-soft)] px-5 py-5 text-center">
                  <p className="inline-flex items-center gap-2 font-display text-xl font-extrabold"><Hammer size={20} aria-hidden /> Under Build</p>
                  <p className="mx-auto mt-1 max-w-[38ch] text-[15px] leading-snug">Online payment is coming soon. To order now, choose cash on delivery.</p>
                </div>
              )}
            </>)}
          </div>
        )}
      </div>
    </dialog>
  );
}
