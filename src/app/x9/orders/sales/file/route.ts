import { verifyAdminSession } from "@/lib/auth";
import { readMonth, toCsv } from "@/lib/sales";
import { soldIn } from "../data";

export async function GET(request: Request) {
  if (!(await verifyAdminSession())) return new Response("Log in first", { status: 401 });
  const month = readMonth(new URL(request.url).searchParams.get("month"));
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // 2026-12-27, which Excel reads as a date
  const rows = (await soldIn(month)).map((o) => [
    day(o.paidAt!), o.code, o.name, o.phone, o.city, o.state, o.pincode, o.items.map((i) => `${i.name} x ${i.qty}`).join("; "),
    o.itemsTotal / 100, (o.deliveryCost ?? 0) / 100, (o.itemsTotal + (o.deliveryCost ?? 0)) / 100, o.paymentMethod === "cod" ? "Cash on delivery" : "Online", o.paymentId ?? "",
  ]);
  return new Response(toCsv([["Paid on", "Order ID", "Name", "Phone", "City", "State", "PIN code", "Items", "Items total", "Delivery", "Total", "Paid by", "Payment ID"], ...rows]), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="src-sales-${month}.csv"`, "Cache-Control": "no-store" },
  });
}
