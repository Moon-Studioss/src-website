import { db } from "@/lib/db";
import { orders, requests } from "@/lib/db/schema";
import { codeTail } from "@/lib/code";
import { inr } from "@/lib/store";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { COD_STAGES, ORDER_STAGES, ProjectRoute, STAGES } from "@/components/ProjectRoute";

export const metadata = {
  title: "Track — SRC e-solutions",
};

const day = (d: Date | string, year?: "numeric") => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year, timeZone: "Asia/Kolkata" });
const card = "mt-8 rounded-3xl border border-[var(--rule)] bg-white p-6";

// The code says what it is: SRC-ORD-... is a store order, everything else a project request.
// Both show only what the owner of the code needs. No name, phone, address or budget:
// anyone who guesses a code could otherwise read them.
export default async function StatusPage({ params }: { params: Promise<{ code: string }> }) {
  const code = `SRC-${codeTail((await params).code)}`;
  return (
    <div className="min-h-screen bg-[var(--paper)] grid-texture-faint">
      <div className="max-w-md mx-auto px-4 pt-8 md:pt-16 pb-16">
        {code.startsWith("SRC-ORD-") ? <OrderStatus code={code} /> : <ProjectStatus code={code} />}
      </div>
    </div>
  );
}

function NotFound({ code }: { code: string }) {
  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-[var(--ink)]">We couldn&apos;t find that code</h1>
      <p className="mt-3 text-[var(--mute)]">
        Nothing matches <span className="mono font-bold text-[var(--ink)]">{code}</span>. Check each character and try again.
      </p>
      <Link href="/status" className="press mt-8 h-12 rounded-full bg-[var(--ink)] text-white font-semibold grid place-items-center">Try another code</Link>
    </>
  );
}

async function OrderStatus({ code }: { code: string }) {
  const [order] = await db
    .select({ status: orders.status, method: orders.paymentMethod, paidAt: orders.paidAt, refundedAt: orders.refundedAt, items: orders.items, itemsTotal: orders.itemsTotal, deliveryCost: orders.deliveryCost, courier: orders.courier, trackingNo: orders.trackingNo, createdAt: orders.createdAt })
    .from(orders)
    .where(eq(orders.code, code))
    .limit(1);
  if (!order) return <NotFound code={code} />;
  const stages = order.method === "cod" ? COD_STAGES : ORDER_STAGES;
  const count = order.items.reduce((n, i) => n + i.qty, 0);

  return (
    <>
      <p className="mono text-sm font-semibold text-[var(--mute)]">Tracking {code}</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight text-[var(--ink)]">Your order of {count} item{count === 1 ? "" : "s"}</h1>
      <p className="mt-2 text-sm text-[var(--mute)]">Started {day(order.createdAt, "numeric")}</p>
      {order.status === "cancelled" ? (
        <div className={card}>
          <h2 className="font-display text-2xl font-extrabold text-[var(--ink)]">Order cancelled</h2>
          <p className="mt-2 text-[var(--mute)]">This order will not be sent. If you didn&apos;t expect this, message us with your order ID.</p>
          {order.paidAt && <p className="mt-3 font-semibold text-[var(--ink)]">{order.refundedAt ? `Your money was sent back on ${day(order.refundedAt, "numeric")}.` : "Your refund is not sent yet. We will send it back to you."}</p>}
        </div>
      ) : (
      <div className={card}>
        <ProjectRoute stages={stages} current={Math.max(0, stages.findIndex((s) => s.status === order.status))} />
        {(order.status === "shipped" || order.status === "delivered") && (order.courier || order.trackingNo) && (
          <p className="mt-5 border-t border-[var(--rule)] pt-4 text-[15px] text-[var(--ink)] break-words">{order.courier || "Courier"}{order.trackingNo && <>: <span className="mono font-bold select-all">{order.trackingNo}</span></>}</p>
        )}
      </div>
      )}
      <ul className="mt-4 rounded-3xl border border-[var(--rule)] bg-white p-6 space-y-2 text-[15px] text-[var(--ink)]">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4"><span className="min-w-0">{i.name} <span className="text-[var(--mute)]">× {i.qty}</span></span><span className="shrink-0 tabular">{inr(i.price * i.qty)}</span></li>
        ))}
        <li className="flex items-baseline justify-between gap-4 border-t border-[var(--rule)] pt-3 font-semibold"><span>Items total</span><span className="font-display text-xl font-extrabold tabular">{inr(order.itemsTotal)}</span></li>
        {order.status !== "cancelled" && (order.deliveryCost === null ? (
          <li className="text-sm text-[var(--mute)]">{order.method === "cod" ? "Cash on delivery. We tell you the delivery cost when we call." : "The delivery cost is extra."}</li>
        ) : (<>
          <li className="flex justify-between gap-4 text-[var(--mute)]"><span>Delivery</span><span className="tabular">{order.deliveryCost === 0 ? "Free" : inr(order.deliveryCost)}</span></li>
          <li className="flex items-baseline justify-between gap-4 font-semibold"><span>{order.method !== "cod" ? "Total" : order.paidAt ? "Paid in cash" : "Cash to pay"}</span><span className="font-display text-xl font-extrabold tabular">{inr(order.itemsTotal + order.deliveryCost)}</span></li>
        </>))}
      </ul>
    </>
  );
}

// Admin saves "in_progress"; older code used "in-progress".
const stageIndex = (status: string) => STAGES.findIndex((s) => s.status === status.replace("-", "_"));

async function ProjectStatus({ code }: { code: string }) {
  const [req] = await db
    .select({ title: requests.title, status: requests.status, deadline: requests.deadline, createdAt: requests.createdAt })
    .from(requests)
    .where(eq(requests.refCode, code))
    .limit(1);
  if (!req) return <NotFound code={code} />;

  return (
    <>
      <p className="mono text-sm font-semibold text-[var(--mute)]">Tracking {code}</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight text-[var(--ink)] break-words">{req.title}</h1>
      <p className="mt-2 text-sm text-[var(--mute)]">Sent {day(req.createdAt)}, due {day(req.deadline, "numeric")}</p>

      {req.status === "rejected" ? (
        <div className={card}>
          <h2 className="font-display text-2xl font-extrabold text-[var(--ink)]">Not this time</h2>
          <p className="mt-2 text-[var(--mute)]">
            We couldn&apos;t take this project. We may be fully booked, or it wasn&apos;t the right fit. You&apos;re welcome to try again.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link href="/build#ideas" className="press h-12 rounded-full bg-[var(--hi)] text-[var(--ink)] font-semibold grid place-items-center">Get another idea</Link>
            <Link href="/submit" className="press h-12 rounded-full border border-[var(--rule)] text-[var(--ink)] font-semibold grid place-items-center">Submit a new request</Link>
          </div>
        </div>
      ) : (
        <div className={card}>
          <ProjectRoute current={Math.max(0, stageIndex(req.status))} />
        </div>
      )}
    </>
  );
}
