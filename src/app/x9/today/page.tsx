import Link from "next/link";
import { and, asc, eq, gt, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, withRetry } from "@/lib/db";
import { orders, productCategories, products, requests } from "@/lib/db/schema";
import { inr, LOW_STOCK, sectionOf } from "@/lib/store";

export const dynamic = "force-dynamic";

const SHOW = 6; // rows per card, the rest is behind the link
const daysLeft = sql<number>`(${requests.deadline} - (now() at time zone 'Asia/Kolkata')::date)::int`;
const due = (n: number) => (n < 0 ? `${-n} day${n === -1 ? "" : "s"} late` : n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : `${n} days left`);

type Row = { key: string; href: string; main: string; sub: string; side: string; bad?: boolean };

function Card({ title, rows, none, all }: { title: string; rows: Row[]; none: string; all: { href: string; label: string } }) {
  return (
    <section className="flex flex-col bg-white border rounded-xl" style={{ borderColor: "var(--rule)" }}>
      <h2 className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 font-bold text-[var(--ink)]">{title}<span className={`min-w-7 rounded-md px-2 py-0.5 text-center text-sm tabular-nums ${rows.length ? "bg-[var(--hi)]" : "bg-[var(--paper-2)] text-[var(--mute)]"}`}>{rows.length}</span></h2>
      {rows.length === 0 ? <p className="px-4 pb-4 text-sm text-[var(--mute)]">{none}</p> : (
        <>
          <ul>
            {rows.slice(0, SHOW).map((r) => (
              <li key={r.key}>
                <Link href={r.href} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm outline-none hover:bg-[var(--paper-2)] focus-visible:bg-[var(--paper-2)]">
                  <span className="min-w-0"><span className="block truncate font-semibold text-[var(--ink)]">{r.main}</span><span className="block truncate text-[var(--mute)]">{r.sub}</span></span>
                  <span className={`shrink-0 font-semibold tabular-nums ${r.bad ? "text-[#B42318]" : "text-[var(--ink)]"}`}>{r.side}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={all.href} className="mt-auto px-4 pt-2 pb-4 text-sm font-semibold text-[var(--ink)] underline underline-offset-4">{rows.length > SHOW ? `${all.label} (${rows.length - SHOW} more)` : all.label}</Link>
        </>
      )}
    </section>
  );
}

export default async function TodayPage() {
  await requireAdmin();
  const some = { id: orders.id, code: orders.code, name: orders.name, city: orders.city, itemsTotal: orders.itemsTotal, deliveryCost: orders.deliveryCost, status: orders.status };
  const ask = { id: requests.id, title: requests.title, name: requests.studentName, ref: requests.refCode, status: requests.status, days: daysLeft };
  const [work, refunds, fresh, close, owed, low, counted, cats] = await withRetry(() => Promise.all([
    db.select(some).from(orders).where(inArray(orders.status, ["cod_new", "packing"])).orderBy(asc(orders.createdAt)),
    db.select(some).from(orders).where(and(eq(orders.status, "cancelled"), isNotNull(orders.paidAt), isNull(orders.refundedAt))).orderBy(asc(orders.updatedAt)),
    db.select(ask).from(requests).where(eq(requests.status, "new")).orderBy(asc(requests.createdAt)),
    db.select(ask).from(requests).where(and(inArray(requests.status, ["accepted", "in_progress"]), lte(daysLeft, 7))).orderBy(asc(requests.deadline)),
    db.select({ ...ask, balance: sql<number>`${requests.priceQuoted} - ${requests.amountPaid}` }).from(requests).where(and(eq(requests.status, "completed"), gt(requests.priceQuoted, requests.amountPaid))).orderBy(asc(requests.updatedAt)),
    db.select({ id: products.id, name: products.name, category: products.category, stock: products.stock }).from(products).where(lte(products.stock, LOW_STOCK)).orderBy(asc(products.stock), asc(products.name)),
    db.$count(products, isNotNull(products.stock)),
    db.select({ name: productCategories.name, section: productCategories.section }).from(productCategories),
  ]));

  const order = (o: (typeof work)[number]): Row => ({ key: o.id, href: `/x9/orders?find=${o.code}`, main: o.name, sub: `${o.code} · ${o.city}`, side: inr(o.itemsTotal + (o.deliveryCost ?? 0)) });
  const project = (r: (typeof fresh)[number]): Row => ({ key: r.id, href: `/x9/${r.id}`, main: r.title, sub: `${r.name} · ${r.ref}`, side: due(r.days), bad: r.days <= 2 });
  const shelf = (p: (typeof low)[number]) => (sectionOf(p, cats) === "3d" ? "/x9/3d-print" : "/x9/store") + "?stock=low";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">Today</h1>
        <p className="mt-0.5 text-sm text-[var(--mute)]">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}. The oldest work is on top.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Orders to confirm" rows={work.filter((o) => o.status === "cod_new").map(order)} none="No orders are waiting for your call." all={{ href: "/x9/orders?tab=cod_new", label: "Open orders to confirm" }} />
        <Card title="Orders to pack" rows={work.filter((o) => o.status === "packing").map(order)} none="Nothing to pack." all={{ href: "/x9/orders?tab=packing", label: "Open orders to pack" }} />
        <Card title="New project requests" rows={fresh.map(project)} none="No new requests." all={{ href: "/x9", label: "Open all requests" }} />
        <Card title="Project deadlines, next 7 days" rows={close.map(project)} none="No accepted project is due this week." all={{ href: "/x9", label: "Open all projects" }} />
        <Card title="Finished projects, money to collect" rows={owed.map((r) => ({ ...project(r), side: inr(r.balance), bad: false }))} none="No finished project has a balance left." all={{ href: "/x9", label: "Open all projects" }} />
        <Card title="Refunds to send" rows={refunds.map(order)} none="No refunds are due." all={{ href: "/x9/orders?tab=cancelled", label: "Open cancelled orders" }} />
        <Card title="Low stock" rows={low.map((p) => ({ key: p.id, href: shelf(p), main: p.name, sub: p.category ?? "No category", side: p.stock === 0 ? "None left" : `${p.stock} left`, bad: p.stock === 0 }))}
          none={counted === 0 ? "No product has a quantity yet. Fill in Qty in Store and 3D Print, and parts with 5 or fewer left show here." : `Every counted part has more than ${LOW_STOCK} left.`} all={{ href: low[0] ? shelf(low[0]) : "/x9/store", label: "Open low stock" }} />
      </div>
    </div>
  );
}
