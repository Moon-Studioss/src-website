import { asc } from "drizzle-orm";
import { db, withRetry } from "@/lib/db";
import { products, productCategories } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { pickTileImages } from "@/lib/store";
import { UnderConstruction } from "@/components/UnderConstruction";
import { BottomTabBar } from "@/components/BottomTabBar";
import Navbar from "@/components/Navbar";
import { StoreProvider } from "./store/StoreContext";
import { Cart } from "./store/Cart";
import { ProductPopup } from "./store/ProductPopup";

// Force Next.js to dynamically check settings on every request (prevents the page from being stuck on cached true/false)
export const dynamic = "force-dynamic";

// The shop is the main site, so its data lives here: the navbar (search, categories, cart) works on every public page.
// One fetch for everything (a few dozen rows): pages, the popup and the cart read it from context.
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSettings();

  // Site-wide switch: the whole public site is replaced by the error page
  if (settings.isUnderConstruction) {
    return <UnderConstruction hideStore={false} />;
  }

  const [allProducts, allCategories] = await Promise.all([
    withRetry(() => db.select().from(products).orderBy(asc(products.name))),
    withRetry(() => db.select().from(productCategories).orderBy(asc(productCategories.name))),
  ]);

  return (
    // Tile photos are picked here, on the server, once per page load: a refresh re-rolls them, with no hydration mismatch
    <StoreProvider ordersClosed={settings.isStoreUnderConstruction} delivery={{ deliveryFee: settings.deliveryFee, freeDeliveryFrom: settings.freeDeliveryFrom }} products={allProducts} categories={allCategories} tileImages={pickTileImages(allCategories, allProducts)}>
      <Navbar />
      {children}
      <Cart />
      <ProductPopup />
      <BottomTabBar />
    </StoreProvider>
  );
}
