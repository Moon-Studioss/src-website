import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db, withRetry } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AllProjects } from "./AllProjects";

export const metadata: Metadata = { title: "Projects we've built — SRC e-solutions" };

// Every project, behind "More" on the home page
export default async function ProjectsPage() {
  const built = await withRetry(() => db.select().from(projects).orderBy(desc(projects.createdAt)));
  return (
    <>
      <Navbar />
      <AllProjects projects={built} />
      <Footer />
    </>
  );
}
