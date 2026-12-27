import { Plus } from "lucide-react";
import type { DeliveryRule } from "@/lib/order";
import { inr } from "@/lib/store";

// Only what the site really does: names of form options, the budget list, "2–3 working days" (submitted/page.tsx) and the
// 4-month rule (app/actions.ts). Change one there, change it here too.
// TODO(client): source code, report and viva help. The answers stay open until he says what is always included.
export const PROJECT_FAQ = [
  { q: "I don't have a project idea. Can you still help?", a: "Yes. Press the red button at the top of this page and it picks an idea for you. Or choose “Not Sure Yet” in the form, then tell us your branch and what interests you." },
  { q: "How much will my project cost?", a: "It depends on what you need and how soon you need it. The form has budget ranges from under ₹1,500 to over ₹10,000, and “Not sure yet” is fine too. We tell you the final price before any work starts." },
  { q: "My review is in a few days. Is it too late?", a: "Send the form with your real deadline, as early as you can. We usually read requests within 2–3 working days. If there isn't time for the full project, we tell you honestly, and a demo version may still be possible." },
  { q: "Do I get the source code, report and PPT?", a: "Write in the form which ones you need. We confirm exactly what you get, and the price, before we start." },
  { q: "Will I be able to explain the project in my viva?", a: "Tell us in the form that you need it explained. Before we start, we agree on what explanation and support you get, so you know what to expect." },
  { q: "My project is half done and not working. Can you fix it?", a: "Choose “Fix / modify an existing project” in the form. Tell us what works, what doesn't and what you used to build it. We check that first, then tell you if we can take it." },
  { q: "Who buys the parts for a hardware project?", a: "You choose. Buy them yourself, or let us arrange them and we add the cost to your price. If you already have some parts, like an Arduino, list them in the form." },
  { q: "What happens after I send the form?", a: "You get a reference code. If we can take your project, we call or WhatsApp you on the number you gave. Enter the code on the Track page any time to see where your project is." },
  { q: "Can I change my request after sending it?", a: "Not on the website, so check everything before you send it. You can send one request every 4 months with the same phone number or email. If something changes, tell us when we contact you." },
];

// How buying from the store works. Same rule: only what the cart (store/Cart.tsx) and the order steps really do.
export const storeFaq = ({ deliveryFee, freeDeliveryFrom }: DeliveryRule) => [
  { q: "How do I place an order?", a: "Add parts to your cart and press Checkout. Fill in your name, phone, email and address, and you get an order ID. You don't need an account." },
  { q: "How do I pay?", a: "In cash when the parcel comes. Choose Cash on delivery at checkout, and we call you to confirm the order. Online payment is being built right now." },
  { q: "How much is delivery?", a: deliveryFee === null ? "It is not included in the items total. We tell you the cost when we call to confirm your order, before anything is sent."
    : freeDeliveryFrom !== null ? "You see the delivery cost at checkout, before you place the order."
    : deliveryFee === 0 ? "Delivery is free." : `${inr(deliveryFee)} for each order, however many parts you buy. It is added to your total in the cart.` },
  { q: "What is the order ID for?", a: "Enter it on the Track page to see where your order is. There is no login, so copy it or take a screenshot." },
  { q: "I can't find a part. Can you get it?", a: "Ask us on WhatsApp with the part name or a photo. We tell you if we can arrange it." },
  { q: "Can you build the whole project for me?", a: "Yes, if we can take it up. Open Build a project, pick an idea or tell us yours, and send the form with your deadline and budget." },
];

export default function Faq({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  return (
    <section id="faq" className="py-16 md:py-20">
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        <h2 className="font-display text-3xl md:text-4xl font-extrabold text-[var(--ink)] mb-6">{title}</h2>
        <div className="flex flex-col gap-2">
          {items.map(({ q, a }) => (
            <details key={q} className="group bg-white rounded-2xl border border-[var(--rule)] open:border-[var(--ink)]">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden">
                {q}
                <Plus size={18} className="shrink-0 transition-transform group-open:rotate-45" />
              </summary>
              <p className="px-5 pb-5 -mt-1 text-[15px] leading-relaxed text-[var(--mute)]">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
