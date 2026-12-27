"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Package, X } from "lucide-react";
import Link from "next/link";
import { maxQty } from "@/lib/store";
import { formatPrice } from "@/lib/utils/helpers";
import { Checkout } from "./Checkout";
import { useStore } from "./StoreContext";
import { Stepper } from "./ProductCard";

// Cart bar (always reachable) + the cart sheet. Its Checkout button opens the checkout window (Checkout.tsx).
export function Cart() {
  const pathname = usePathname();
  // Phones: the floating button takes over once the navbar's cart has scrolled away, so there is only ever one
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 90);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const { lines, count, total, bump, cartOpen, setCartOpen, changeQty, ordersClosed, delivery } = useStore();
  // A fixed price is shown here. "Free above" is shown at checkout only, as the owner asked.
  const fixed = delivery.freeDeliveryFrom === null ? delivery.deliveryFee : null;

  const [checkout, setCheckout] = useState(false);

  return (
    <>
      {/* Phones only (desktop has the cart in the sticky navbar), and not over the project form's own buttons */}
      <AnimatePresence>
        {count > 0 && scrolled && !cartOpen && pathname !== "/submit" && pathname !== "/build" && (
          <motion.button
            key="cartbar"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            onClick={() => setCartOpen(true)}
            aria-label={`View cart, ${count} item${count === 1 ? "" : "s"}, ${formatPrice(total)}`}
            className="md:hidden fixed z-40 right-4 bottom-[calc(var(--tab-h)+env(safe-area-inset-bottom,0px)+16px)] grid h-15 w-15 place-items-center rounded-full border-2 border-[var(--paper)] bg-[var(--ink)] text-white shadow-[0_16px_32px_-12px_rgb(22_35_58/.7)] outline-none focus-visible:ring-4 focus-visible:ring-[var(--hi)]"
          >
            <ShoppingBag size={24} aria-hidden />
            <motion.span key={bump} initial={{ scale: 1.35 }} animate={{ scale: 1 }} className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full border-2 border-[var(--paper)] bg-[var(--hi)] px-1 text-xs font-bold text-[var(--ink)] tabular">
              {count}
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Cart sheet: slides up on phones, from the right on desktop */}
      <AnimatePresence>
        {cartOpen && (
          <div className="fixed inset-0 z-[60] flex items-end md:items-stretch md:justify-end" role="dialog" aria-modal="true" aria-label="Your cart">
            <motion.div
              className="absolute inset-0 bg-[var(--ink)]/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartOpen(false)}
            />
            <motion.div
              className="relative w-full md:max-w-sm max-h-[88vh] md:max-h-none md:h-full bg-white rounded-t-3xl md:rounded-none flex flex-col"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="md:hidden mx-auto mt-2 w-10 h-1.5 rounded-full bg-[var(--rule)]" aria-hidden />
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--rule)]">
                <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">Your cart ({count})</h2>
                <button onClick={() => setCartOpen(false)} aria-label="Close cart" autoFocus className="press grid place-items-center w-10 h-10 rounded-full hover:bg-[var(--paper-2)]">
                  <X size={20} />
                </button>
              </div>

              {lines.length === 0 ? (
                <div className="flex-1 grid place-items-center px-6 py-14 text-center">
                  <div>
                    <ShoppingBag size={36} className="mx-auto mb-3 text-[var(--rule)]" />
                    <p className="font-semibold text-[var(--ink)]">Your cart is empty</p>
                    <p className="mt-1 text-sm text-[var(--mute)]">Add parts, then check out here.</p>
                    <Link href="/store" onClick={() => setCartOpen(false)} className="press mt-4 inline-grid place-items-center h-10 px-5 rounded-full border border-[var(--ink)] text-sm font-semibold">Browse parts</Link>
                  </div>
                </div>
              ) : (
                <>
                  <ul className="flex-1 overflow-y-auto divide-y divide-[var(--rule)]">
                    {lines.map(({ product, qty }) => {
                      const img = (product.images as string[] | null)?.[0];
                      return (
                        <li key={product.id} className="flex gap-4 px-5 py-4 items-center">
                          <div className="w-14 h-14 rounded-xl bg-[var(--paper-2)] overflow-hidden grid place-items-center shrink-0">
                            {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <Package size={22} className="text-[var(--mute)]" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[var(--ink)] truncate">{product.name}</p>
                            <p className="text-sm text-[var(--mute)]">{formatPrice(product.price * qty)}</p>
                          </div>
                          <Stepper qty={qty} max={maxQty(product)} onQty={(d) => changeQty(product, d)} name={product.name} />
                        </li>
                      );
                    })}
                  </ul>
                  <div className="border-t border-[var(--rule)] px-5 pt-4 space-y-3 overflow-y-auto" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
                    {fixed !== null && (
                      <div className="space-y-1 text-sm text-[var(--mute)]">
                        <p className="flex justify-between"><span>Items total</span><span>{formatPrice(total)}</span></p>
                        <p className="flex justify-between"><span>Delivery</span><span>{fixed === 0 ? "Free" : formatPrice(fixed)}</span></p>
                      </div>
                    )}
                    <div className="flex justify-between items-baseline">
                      <span className="text-[var(--mute)]">{fixed === null ? "Items total" : "Total"}</span>
                      <span className="font-display text-2xl font-extrabold text-[var(--ink)]">{formatPrice(total + (fixed ?? 0))}</span>
                    </div>
                    <button onClick={() => { setCartOpen(false); setCheckout(true); }} disabled={ordersClosed} className="press w-full h-13 rounded-full bg-[var(--hi)] text-[var(--ink)] font-bold text-base hover:bg-[#FFC81F] outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)]/30 disabled:opacity-45 disabled:cursor-not-allowed">
                      Checkout
                    </button>
                    <p className={`text-center ${ordersClosed ? "text-sm font-bold text-red-600" : "text-xs text-[var(--mute)]"}`}>
                      {ordersClosed ? "Ordering is not available right now. Please try again later." : fixed !== null ? "No login needed." : delivery.deliveryFee !== null ? "No login needed. Delivery is added at checkout." : "No login needed. Delivery is not included yet."}
                    </p>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Checkout open={checkout} onClose={() => setCheckout(false)} />
    </>
  );
}
