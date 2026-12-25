import Footer from "@/components/Footer";
import { ConstructionPopup } from "@/components/ConstructionPopup";
import { getSettings } from "@/lib/settings";
import { FlipHint } from "./FlipHint";

export const metadata = {
  title: "Store — SRC e-solutions",
  description: "Buy electronic components, microcontrollers, sensors, modules and more from SRC e-solutions.",
};

// Data, navbar, cart and popup live in the public layout one level up
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <FlipHint />
      </div>
      <div className="pb-20 md:pb-24">{children}</div>
      {settings.isStoreUnderConstruction && <ConstructionPopup title="Orders Paused" text="Ordering is not available right now. Please try again later." bold />}
      <Footer />
    </div>
  );
}
