import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, withRetry } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { ProjectsAdminClient } from "./ProjectsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  await requireAdmin();
  return <ProjectsAdminClient projects={await withRetry(() => db.select().from(projects).orderBy(desc(projects.createdAt)))} />;
}
