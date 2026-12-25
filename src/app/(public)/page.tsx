import Faq, { STORE_FAQ } from "@/components/Faq";
import Footer from "@/components/Footer";
import { HomeShop } from "./store/HomeShop";

// The shop is the home page. Project building (idea machine, past work, form) lives at /build.
export default function HomePage() {
  return (
    <>
      <main className="bg-[var(--paper)]">
        <HomeShop />
        <Faq title="Questions before you order" items={STORE_FAQ} />
      </main>
      <Footer />
    </>
  );
}
