import { getSection } from "./actions";
import { StoreAdminClient } from "./StoreAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminStorePage({ searchParams }: { searchParams: Promise<{ stock?: string | string[] }> }) {
  const low = (await searchParams).stock === "low"; // from the Today page
  const { products, categories } = await getSection("parts");
  return <StoreAdminClient key={String(low)} startStock={low ? "low" : "all"} section="parts" initialProducts={products} initialCategories={categories} />;
}
