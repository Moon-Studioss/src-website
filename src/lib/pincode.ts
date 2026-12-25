import "server-only";

export type PinPlace = { valid: true; city: string; state: string } | { valid: false } | { valid: null };

/** Looks an Indian PIN code up in India Post's public list. valid is null when that service is down. */
export async function lookupPin(pin: string): Promise<PinPlace> {
  if (!/^[1-9]\d{5}$/.test(pin)) return { valid: false };
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(4000), next: { revalidate: 86400 } });
    const [r] = await res.json();
    if (r?.Status === "Success" && r.PostOffice?.length) return { valid: true, city: r.PostOffice[0].District, state: r.PostOffice[0].State };
    return { valid: r?.Status === "Error" || r?.Status === "404" ? false : null };
  } catch {
    return { valid: null };
  }
}
