import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import { INFO_PAGES } from "@/lib/info-pages";
import { whatsappLink } from "@/lib/store";

const COLUMNS = [
  { title: "Shop", links: [["/store", "Components"], ["/store?s=3d", "Printables"], ["/#new", "New arrivals"], ["/#order", "How to order"], ["/status", "Track order"]] },
  { title: "Projects", links: [["/build", "Build a project"], ["/projects", "Our work"], ["/status", "Track project"]] },
  { title: "Help", links: INFO_PAGES.map((p) => [`/info/${p.slug}`, p.title]) },
];
const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

export default function Footer() {
  return (
    <footer className="bg-[var(--ink)] text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-12 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1.4fr] gap-x-6 gap-y-10">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p className="flex items-baseline gap-1.5 select-none">
              <span className="font-display text-2xl font-extrabold">SRC</span>
              <span className="text-lg text-white/70">e-solutions</span>
            </p>
            <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-white/70">Electronic parts and 3D prints for your project, and a team that can build the whole thing.</p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="font-semibold">{c.title}</p>
              <ul className="mt-3 space-y-2.5 text-[15px] text-white/70">
                {c.links.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p className="font-semibold">Talk to us</p>
            <ul className="mt-3 space-y-2.5 text-[15px] text-white/70">
              {WHATSAPP && (
                <li>
                  <a href={whatsappLink(WHATSAPP, "Hi! I have a question.")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                    <MessageCircle size={16} aria-hidden /> Message us on WhatsApp
                  </a>
                </li>
              )}
              <li>
                <a href="https://maps.app.goo.gl/eCW1CFXnV53qjFi26?g_st=aw" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                  <MapPin size={16} aria-hidden /> Visit our office, Vijayawada
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-white/15 pt-6 text-sm text-white/60">© {new Date().getFullYear()} SRC e-solutions</p>
      </div>
    </footer>
  );
}
