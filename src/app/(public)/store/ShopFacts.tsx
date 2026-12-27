import { MapPin, ReceiptText, UserRoundCheck } from "lucide-react";

// Only things that are true today. No order counts, free delivery or return promises until the owner confirms them.
const FACTS = [
  { icon: UserRoundCheck, fact: "No login needed", link: "How to order", href: "#order" },
  { icon: ReceiptText, fact: "An ID for every order", link: "Track yours", href: "/status" },
  { icon: MapPin, fact: "Office in Vijayawada", link: "Get directions", href: "https://maps.app.goo.gl/eCW1CFXnV53qjFi26?g_st=aw" },
];

/** Why buy here: one slim line under the banners, three short rows below desktop. Each fact links to its proof. */
export function ShopFacts() {
  return (
    <div className="w-full max-w-7xl lg:max-w-[1600px] mx-auto px-4 md:px-6 pt-3 pb-5 md:pt-4 md:pb-7">
      <ul className="grid lg:grid-cols-3 rounded-2xl border border-[var(--rule)] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] lg:py-3">
        {FACTS.map(({ icon: Icon, fact, link, href }) => (
          <li key={fact} className="flex items-center justify-between lg:justify-center gap-3 xl:gap-4 px-4 xl:px-6 text-sm xl:text-base text-[var(--ink)]">
            <span className="flex items-center gap-2.5 font-medium"><Icon aria-hidden size={20} strokeWidth={1.75} className="shrink-0" />{fact}</span>
            <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="shrink-0 py-2.5 lg:py-1 text-[var(--mute)] underline-offset-4 hover:text-[var(--ink)] hover:underline rounded outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]">{link}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
