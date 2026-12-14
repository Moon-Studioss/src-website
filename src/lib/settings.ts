import "server-only";
import { eq, getTableColumns } from "drizzle-orm";
import { db, withRetry } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { hashPassword } from "@/lib/password";

// Not a "use server" file on purpose: everything exported from one of those can be called by any visitor.

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- taken out so it is never read along with the rest
const { adminPassword, ...withoutPassword } = getTableColumns(settings);

/** Site settings, without the admin password. Creates the row on first use. */
export async function getSettings() {
  const read = () => withRetry(() => db.select(withoutPassword).from(settings).limit(1));
  const [row] = await read();
  if (row) return row;
  if (!process.env.ADMIN_PASSWORD) throw new Error("ADMIN_PASSWORD is not set");
  await db.insert(settings).values({ adminPassword: await hashPassword(process.env.ADMIN_PASSWORD) });
  return (await read())[0];
}

/** For the login only */
export async function storedPassword() {
  const { id } = await getSettings();
  const [row] = await withRetry(() => db.select({ value: settings.adminPassword }).from(settings).where(eq(settings.id, id)));
  return { id, value: row.value };
}
