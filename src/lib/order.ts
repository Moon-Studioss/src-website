// Checkout rules (no DB, no React), shared by the form and the server. Check: node src/lib/order.check.ts

/** What we need to deliver an order without a login. Everything but the landmark is required. */
export type Delivery = { name: string; phone: string; email: string; pincode: string; street: string; landmark: string; city: string; state: string };
export const noDelivery: Delivery = { name: "", phone: "", email: "", pincode: "", street: "", landmark: "", city: "", state: "" };
export type DeliveryErrors = Partial<Record<keyof Delivery, string>>;

const MAX: Record<keyof Delivery, number> = { name: 100, phone: 20, email: 254, pincode: 6, street: 300, landmark: 150, city: 80, state: 60 };

/** Trims and checks the form. `errors` is empty when it is good to save. */
export function cleanDelivery(input: unknown): { data: Delivery; errors: DeliveryErrors } {
  const f = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const data = { ...noDelivery };
  const errors: DeliveryErrors = {};
  for (const k of Object.keys(noDelivery) as (keyof Delivery)[]) {
    data[k] = typeof f[k] === "string" ? (f[k] as string).trim().replace(/\s+/g, " ") : "";
    if (data[k].length > MAX[k]) errors[k] = `Keep this under ${MAX[k]} characters.`;
  }
  // "+91 98765 43210" and "098765 43210" are the same phone
  data.phone = data.phone.replace(/[\s()-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
  data.email = data.email.toLowerCase();

  if (data.name.length < 2) errors.name ??= "Enter your full name.";
  if (!/^[6-9]\d{9}$/.test(data.phone)) errors.phone = "Enter a 10-digit mobile number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email ??= "Enter a correct email address.";
  if (!/^[1-9]\d{5}$/.test(data.pincode)) errors.pincode = "Enter a 6-digit PIN code.";
  if (data.street.length < 5) errors.street ??= "Enter your house number and street.";
  if (data.city.length < 2) errors.city ??= "Enter your city or town.";
  if (data.state.length < 2) errors.state ??= "Enter your state.";
  return { data, errors };
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Cart lines from the browser: product id and quantity only. Prices always come from the database. */
export function cleanLines(input: unknown): { id: string; qty: number }[] {
  const qty = new Map<string, number>();
  for (const l of Array.isArray(input) ? input.slice(0, 200) : []) {
    if (isUuid(l?.id) && Number.isInteger(l.qty) && l.qty > 0) qty.set(l.id, Math.min(99, (qty.get(l.id) ?? 0) + l.qty));
  }
  return [...qty].map(([id, q]) => ({ id, qty: q }));
}

export type OrderItem = {
  id: string; name: string; sku: string | null; price: number; qty: number; // price in paise, on the day of the order
  taken?: number; // set when paid (COD: when confirmed): how many came off the stock count, so a cancelled order puts back exactly that
  short?: number; // set at the same moment: how many we did not have
};

/** How delivery is charged (Admin > Settings), in paise. No fee: told on the phone. Only a fee: fixed. Both: free from that items total. */
export type DeliveryRule = { deliveryFee: number | null; freeDeliveryFrom: number | null };

/** The delivery cost of a cart. null = not known yet, the owner tells it on the phone. */
export const deliveryFor = ({ deliveryFee, freeDeliveryFrom }: DeliveryRule, itemsTotal: number) =>
  deliveryFee !== null && freeDeliveryFrom !== null && itemsTotal >= freeDeliveryFrom ? 0 : deliveryFee;

/** Rupees typed by the owner ("60", "60.50", "₹1,200") as paise. undefined = not a price. */
export function toPaise(typed: unknown): number | undefined {
  const t = typeof typed === "string" ? typed.replace(/[₹,\s]/g, "") : "";
  return /^\d{1,5}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : undefined;
}

/** Paying for `qty`: what is left, what came off, and what is missing. An uncounted product (null) stays uncounted. */
export function takeStock(stock: number | null, qty: number): { left: number | null; taken: number; short: number } {
  if (stock === null) return { left: null, taken: 0, short: 0 };
  const taken = Math.min(stock, qty);
  return { left: stock - taken, taken, short: qty - taken };
}
