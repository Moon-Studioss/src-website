import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, withRetry } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import IdeaMachine from "@/components/IdeaMachine";
import HowItWorks from "@/components/HowItWorks";
import Portfolio from "@/components/Portfolio";
import Faq, { PROJECT_FAQ } from "@/components/Faq";
import CTABand from "@/components/CTABand";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Build a Project — SRC e-solutions",
  description: "Pick a project idea or bring your own. We build student projects end-to-end: web, mobile, ML/AI, IoT and hardware.",
};

export default async function BuildPage() {
  // Trouble loading the showcase must not take the page down with it
  const built = await withRetry(() => db.select().from(projects).orderBy(desc(projects.createdAt))).catch(() => []);

  return (
    <>
      <main>
        {/* Hero: the Idea Machine is the first thing students meet */}
        {/* Fills the first screen on desktop, content centred vertically. Phones: tight, so the whole machine shows above the dock */}
        <section id="ideas" className="grid-texture-faint flex flex-col md:min-h-[calc(100svh-var(--nav-h))]">
          <div className="w-full my-auto max-w-6xl mx-auto px-4 md:px-6 pt-5 md:pt-12 pb-6 md:pb-12 grid md:grid-cols-[1fr_minmax(0,480px)] gap-4 md:gap-16 items-center">
            <div>
              <h1 className="font-display text-[36px] leading-[1.02] md:text-7xl font-extrabold text-[var(--ink)]">
                No project idea?
                <br />
                <span className="hl">Here you go.</span>
              </h1>
              <p className="hidden md:block mt-5 text-lg text-[var(--mute)] max-w-[34ch]">
                Plug the wire into ENG or STEM, then press the red button. Every idea is a project we can build for you.
              </p>
              <p className="mt-3 md:mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-[var(--ink)]">
                <span className="font-semibold">Have an idea already?</span>
                <Link
                  href="/submit"
                  className="press inline-flex items-center h-9 px-4 rounded-full border-2 border-[var(--ink)] font-semibold hover:bg-[var(--ink)] hover:text-white transition-colors"
                >
                  Tell us about it
                </Link>
              </p>
            </div>
            <IdeaMachine projects={built} />
          </div>
        </section>
        <HowItWorks />
        <Portfolio projects={built} />
        <Faq title="Questions students ask" items={PROJECT_FAQ} />
        <CTABand />
      </main>
      <Footer />
    </>
  );
}
