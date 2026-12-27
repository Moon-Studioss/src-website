import Faq, { storeFaq } from "@/components/Faq";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/settings";
import { HomeShop } from "./store/HomeShop";

// The shop is the home page. Project building (idea machine, past work, form) lives at /build.
export default async function HomePage() {
  const settings = await getSettings();
  return (
    <>
      <main className="bg-[var(--paper)]">
        <HomeShop />
        <Faq title="Questions before you order" items={storeFaq(settings)} />
      </main>
      <Footer />
    </>
  );
}
