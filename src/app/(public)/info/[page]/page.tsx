import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, MessageCircle } from "lucide-react";
import Footer from "@/components/Footer";
import { INFO_PAGES, UPDATED } from "@/lib/info-pages";
import { whatsappLink } from "@/lib/store";

type Props = { params: Promise<{ page: string }> };
const find = async ({ params }: Props) => { const { page } = await params; return INFO_PAGES.find((p) => p.slug === page); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = await find(props);
  return page ? { title: `${page.title} — SRC e-solutions`, description: page.intro } : {};
}

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
const button = "press inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]/30";

export default async function InfoPage(props: Props) {
  const page = await find(props);
  if (!page) notFound();
  return (
    <>
      <main className="mx-auto max-w-7xl px-4 md:px-6 pt-8 md:pt-14 pb-16 md:pb-24 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Help pages" className="max-lg:order-last max-lg:border-t max-lg:border-[var(--rule)] max-lg:pt-6">
          <ul className="grid gap-1 max-lg:grid-cols-2 lg:sticky lg:top-40">
            {INFO_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={`/info/${p.slug}`} aria-current={p === page ? "page" : undefined} className={`block rounded-xl px-3 py-2.5 text-[15px] outline-none hover:bg-[var(--paper-2)] focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${p === page ? "bg-[var(--paper-2)] font-semibold text-[var(--ink)]" : "text-[var(--mute)]"}`}>{p.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="max-w-[68ch] text-[var(--ink)]">
          <h1 className="font-display text-4xl md:text-5xl font-extrabold">{page.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-[var(--mute)]">{page.intro}</p>
          {page.sections.map((s) => (
            <section key={s.h} className="mt-9">
              <h2 className="font-display text-xl md:text-2xl font-extrabold">{s.h}</h2>
              {s.text.map((t) => <p key={t} className="mt-2.5 leading-relaxed">{t}</p>)}
            </section>
          ))}
          <div className="mt-10 flex flex-col sm:flex-row flex-wrap gap-3">
            {WHATSAPP && <a href={whatsappLink(WHATSAPP, "Hi! I have a question.")} target="_blank" rel="noopener noreferrer" className={`${button} bg-[var(--ink)] text-white`}><MessageCircle size={18} aria-hidden /> Message us on WhatsApp</a>}
            <a href="https://maps.app.goo.gl/eCW1CFXnV53qjFi26?g_st=aw" target="_blank" rel="noopener noreferrer" className={`${button} border border-[var(--rule)]`}><MapPin size={18} aria-hidden /> Visit our office, Vijayawada</a>
          </div>
          {page.policy && <p className="mt-10 text-sm text-[var(--mute)]">Last updated: {UPDATED}</p>}
        </article>
      </main>
      <Footer />
    </>
  );
}
