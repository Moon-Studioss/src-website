import { db, withRetry } from "@/lib/db";
import { requests } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { RequestListClient } from "./RequestListClient";

import { deleteOldRequests } from "@/lib/cleanup";
import { getSettings } from "@/lib/settings";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdmin(); // proxy.ts already redirects visitors; this keeps the data safe if that is ever bypassed
  const currentSettings = await getSettings();
  await deleteOldRequests(currentSettings).catch((e) => console.error("Old requests were not deleted", e)); // the list still opens

  const allRequests = await withRetry(() => db.select().from(requests).orderBy(desc(requests.createdAt)));

  return <RequestListClient initialRequests={allRequests} autoDeleteTimer={currentSettings.autoDeleteTimer} />;
}
