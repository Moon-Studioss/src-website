"use client";

import { useState, useTransition } from "react";
import { toPaise } from "@/lib/order";
import { inr } from "@/lib/store";
import { saveMoney } from "../actions";

const field = "mt-1 h-11 w-full rounded-lg border bg-white px-3 text-sm font-normal text-[var(--ink)] outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)]";
const rupees = (paise: number | null) => (paise ? String(paise / 100) : "");

// What the project costs and what came in so far. Private: the student never sees this on the Track page.
export function MoneyForm({ id, priceQuoted, amountPaid }: { id: string; priceQuoted: number | null; amountPaid: number }) {
  const [price, setPrice] = useState(rupees(priceQuoted));
  const [paid, setPaid] = useState(rupees(amountPaid));
  const [problem, setProblem] = useState("");
  const [busy, start] = useTransition();
  const same = (price.trim() ? toPaise(price) : null) === priceQuoted && (paid.trim() ? toPaise(paid) : 0) === amountPaid;

  const save = (newPaid = paid) => {
    setProblem("");
    setPaid(newPaid);
    start(async () => {
      const { error } = await saveMoney(id, price, newPaid).catch(() => ({ error: "Could not save. Check your internet and try again." }));
      if (error) setProblem(error);
    });
  };

  return (
    <section>
      <h2 className="inline-block bg-[var(--ink)] text-white text-xs font-bold tracking-wider px-3 py-1.5 rounded-md border-l-4 border-[var(--hi)] mb-4">MONEY</h2>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-wrap items-end gap-3">
        <label className="w-36 text-sm font-semibold text-[var(--ink)]">Price agreed (₹)
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" maxLength={9} autoComplete="off" className={field} style={{ borderColor: "var(--rule)" }} />
        </label>
        <label className="w-36 text-sm font-semibold text-[var(--ink)]">Paid so far (₹)
          <input value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" maxLength={9} autoComplete="off" className={field} style={{ borderColor: "var(--rule)" }} />
        </label>
        <button disabled={busy || same} className="press h-11 rounded-lg bg-[var(--hi)] px-5 text-sm font-bold text-[var(--ink)] disabled:opacity-40">{busy ? "Saving…" : "Save"}</button>
      </form>
      {problem && <p role="alert" className="mt-2 text-sm font-semibold text-[#B42318]">{problem}</p>}
      {priceQuoted !== null && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-[var(--ink)]">{priceQuoted > amountPaid ? <>Balance to collect: <b className="text-lg tabular-nums">{inr(priceQuoted - amountPaid)}</b></> : <b className="text-[var(--go)]">Fully paid</b>}</p>
          {priceQuoted > amountPaid && same && <button disabled={busy} onClick={() => save(rupees(priceQuoted))} className="press h-11 rounded-lg border bg-white px-4 text-sm font-semibold text-[var(--ink)] disabled:opacity-40" style={{ borderColor: "var(--rule)" }}>Balance received</button>}
        </div>
      )}
      <p className="mt-2 text-sm text-[var(--mute)]">Put the advance in “Paid so far”, and add later payments to it. Only you see this.</p>
    </section>
  );
}
