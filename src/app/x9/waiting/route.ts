import { inArray, eq } from "drizzle-orm";
import { verifyAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { orders, requests } from "@/lib/db/schema";

// The red numbers in the admin menu, by tab address: requests he has not opened yet, and orders to confirm or pack.
export async function GET() {
  if (!(await verifyAdminSession())) return new Response("Log in first", { status: 401 });
  const [build, order] = await Promise.all([
    db.$count(requests, eq(requests.status, "new")),
    db.$count(orders, inArray(orders.status, ["cod_new", "packing"])),
  ]);
  return Response.json({ "/x9": build, "/x9/orders": order });
}
