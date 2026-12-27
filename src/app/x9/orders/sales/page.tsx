import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { moveMonth, readMonth, salesOf } from "@/lib/sales";
import { inr } from "@/lib/store";
import { soldIn } from "./data";

export const dynamic = "force-dynamic";

const step = "press grid h-11 w-11 place-items-center rounded-lg border bg-white text-[var(--ink)]";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  await requireAdmin();
  const month = readMonth((await searchParams).month), now = readMonth(undefined);
  const s = salesOf(await soldIn(month));
  const rule = { borderColor: "var(--rule)" };
  const name = new Date(`${month}-15`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  return (
    <div className="space-y-5">
      <Link href="/x9/orders" className="inline-block text-sm font-semibold underline underline-offset-4">Back to orders</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">Store sales, {name}</h1>
          <p className="mt-0.5 text-sm text-[var(--mute)]">Counted on the day the money came in. Cancelled orders and student projects are not in here.</p>
        </div>
        <div className="flex gap-2">
          <Link href={`?month=${moveMonth(month, -1)}`} aria-label="Month before" className={step} style={rule}><ChevronLeft size={18} /></Link>
          {month < now && <Link href={`?month=${moveMonth(month, 1)}`} aria-label="Month after" className={step} style={rule}><ChevronRight size={18} /></Link>}
          {s.orders > 0 && <a href={`/x9/orders/sales/file?month=${month}`} download className="press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--hi)] px-5 text-sm font-bold text-[var(--ink)]"><Download size={16} aria-hidden /> Download for Excel</a>}
        </div>
      </div>
      {s.orders === 0 ? <p className="rounded-xl border bg-white p-8 text-center text-sm text-[var(--mute)]" style={rule}>No money came in from the store this month.</p> : (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border bg-white p-5 md:grid-cols-4" style={rule}>
            {[["Total received", inr(s.total)], ["Items", inr(s.items)], ["Delivery", inr(s.delivery)], ["Orders", String(s.orders)]].map(([k, v]) => (
              <div key={k}><dt className="text-sm text-[var(--mute)]">{k}</dt><dd className="text-2xl font-bold text-[var(--ink)] tabular-nums">{v}</dd></div>
            ))}
          </dl>
          <div className="rounded-xl border bg-white p-5" style={rule}>
            <h2 className="font-bold text-[var(--ink)]">What sold</h2>
            <table className="mt-2 w-full text-left text-sm">
              <thead className="text-[var(--mute)]"><tr><th className="py-2 font-medium">Item</th><th className="py-2 text-right font-medium">Sold</th><th className="py-2 text-right font-medium">Amount</th></tr></thead>
              <tbody>{s.parts.map((p, i) => <tr key={i} className="border-t text-[var(--ink)]" style={rule}><td className="py-2.5 pr-3">{p.name}</td><td className="py-2.5 text-right font-semibold tabular-nums">{p.qty}</td><td className="py-2.5 pl-4 text-right tabular-nums">{inr(p.total)}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
