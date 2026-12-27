import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, withRetry } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { isUuid } from "@/lib/order";
import { inr } from "@/lib/store";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Packing slip — SRC e-solutions" };

// Goes in the parcel. Not a GST invoice: that needs the shop's GST number and tax rates.
export default async function SlipPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [o] = isUuid(id) ? await withRetry(() => db.select().from(orders).where(eq(orders.id, id)).limit(1)) : [];
  if (!o) notFound();
  const cod = o.paymentMethod === "cod", total = o.itemsTotal + (o.deliveryCost ?? 0);
  const line = "border-[var(--ink)]/30";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href={`/x9/orders?find=${o.code}`} className="py-2 text-sm font-semibold underline underline-offset-4">Back to the order</Link>
        <PrintButton />
      </div>
      <article className="mx-auto max-w-2xl rounded-xl border bg-white p-6 text-[var(--ink)] sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0" style={{ borderColor: "var(--rule)" }}>
        <header className={`flex items-start justify-between gap-4 border-b-2 pb-4 ${line}`}>
          <div><p className="text-xl font-extrabold">SRC e-solutions</p><p className="text-sm">Vijayawada</p></div>
          <div className="text-right"><h1 className="text-sm font-bold">Packing slip</h1><p className="font-mono text-lg font-bold">{o.code}</p><p className="text-sm">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</p></div>
        </header>
        <div className="flex flex-wrap items-start justify-between gap-5 py-5">
          <div className="max-w-sm break-words">
            <p className="text-sm font-bold">Deliver to</p>
            <p className="mt-1 text-lg font-bold">{o.name}</p>
            <p>{[o.street, o.landmark].filter(Boolean).join(", ")}</p>
            <p>{o.city}, {o.state} <b>{o.pincode}</b></p>
            <p className="mt-1">Phone: <b>{o.phone}</b></p>
          </div>
          <div className={`rounded-lg border-2 px-4 py-3 text-center ${line}`}>
            <p className="text-sm font-bold">{o.paidAt ? "Paid" : cod ? "Cash to collect" : "Not paid yet"}</p>
            <p className="text-2xl font-extrabold tabular-nums">{inr(total)}</p>
            {o.deliveryCost === null && <p className="text-sm">without delivery</p>}
          </div>
        </div>
        <table className="w-full text-left text-[15px]">
          <thead><tr className={`border-y ${line}`}><th className="w-20 py-2">Packed</th><th className="py-2">Item</th><th className="w-14 py-2 text-right">Qty</th><th className="w-24 py-2 text-right">Price</th></tr></thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id} className={`break-inside-avoid border-b ${line}`}>
                <td className="py-2.5"><span aria-hidden className="block h-4 w-4 border-2 border-[var(--ink)]" /></td>
                <td className="py-2.5 pr-3">{i.name}{i.sku && <span className="block text-sm opacity-70">{i.sku}</span>}</td>
                <td className="py-2.5 text-right text-lg font-bold tabular-nums">{i.qty}</td>
                <td className="py-2.5 text-right tabular-nums">{inr(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-3 grid w-60 grid-cols-2 gap-y-1 text-[15px] [&>dd]:text-right [&>dd]:tabular-nums">
          <dt>Items</dt><dd>{inr(o.itemsTotal)}</dd>
          <dt>Delivery</dt><dd>{o.deliveryCost === null ? "Not added" : o.deliveryCost === 0 ? "Free" : inr(o.deliveryCost)}</dd>
          <dt className="font-bold">Total</dt><dd className="font-bold">{inr(total)}</dd>
        </dl>
        <p className={`mt-6 border-t pt-3 text-sm ${line}`}>Something wrong or missing? Message us with your order ID and a photo.</p>
      </article>
    </div>
  );
}
