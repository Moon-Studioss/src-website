"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { UTApi } from "uploadthing/server";
import { requireAdmin } from "@/lib/auth";
import { db, withRetry } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { cleanProject, uploadKey, type ProjectInput } from "@/lib/projects";

const refresh = () => { revalidatePath("/x9/projects"); revalidatePath("/build"); revalidatePath("/projects"); };

const photoOf = async (id: string) => (await withRetry(() => db.select({ image: projects.image }).from(projects).where(eq(projects.id, id))))[0]?.image;

// A photo no card uses any more leaves the storage too. Done after the reply; a failure only leaves a spare file behind.
const dropPhoto = (url: string | null | undefined) => {
  const key = uploadKey(url);
  if (key) after(() => new UTApi().deleteFiles(key).catch((e) => console.error("Old project photo not deleted:", e)));
};

/** Adds a project, or changes the one with this id. Returns a message only when something needs fixing. */
export async function saveProject(input: ProjectInput, id?: string): Promise<string | undefined> {
  await requireAdmin();
  const res = cleanProject(input);
  if ("error" in res) return res.error;
  if (id) {
    const old = await photoOf(id);
    await withRetry(() => db.update(projects).set({ ...res.data, updatedAt: new Date() }).where(eq(projects.id, id)));
    if (old !== res.data.image) dropPhoto(old);
  } else await db.insert(projects).values(res.data); // no retry: a lost reply would add it twice
  refresh();
}

export async function deleteProject(id: string) {
  await requireAdmin();
  const old = await photoOf(id);
  await withRetry(() => db.delete(projects).where(eq(projects.id, id)));
  dropPhoto(old);
  refresh();
}
