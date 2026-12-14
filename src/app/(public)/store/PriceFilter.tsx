"use client";

import { useRef, useState } from "react";

const rupees = (n: number) => n.toLocaleString("en-IN");

// Typed price: applied on Enter or when leaving the box, so half-typed numbers never empty the list
function PriceBox({ label, name, value, onCommit }: { label: string; name: string; value: number; onCommit: (n: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = parseFloat(draft.replace(/[^\d.]/g, ""));
    onCommit(Number.isNaN(n) ? null : Math.round(n));
    setDraft(null);
  };
  return (
    <label className="min-w-0 flex-1 cursor-text rounded-xl border border-[var(--rule)] bg-white px-3 py-1.5 transition-colors hover:border-[var(--mute)] focus-within:border-[var(--ink)] focus-within:ring-4 focus-within:ring-[var(--hi-soft)]">
      <span className="block text-[11px] leading-4 text-[var(--mute)]">{label}</span>
      <span className="flex items-center gap-0.5 text-[15px] font-semibold leading-5 text-[var(--ink)]">
        <span aria-hidden>₹</span>
        <input
          type="text" inputMode="numeric" autoComplete="off" aria-label={name}
          className="w-full min-w-0 bg-transparent outline-none tabular"
          value={draft ?? rupees(value)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); }}
        />
      </span>
    </label>
  );
}

/** Two-handle price slider with a box for each end. `stops` are the round prices the handles stop at (priceStops in lib/store.ts);
 *  the boxes take any price. An end that sits on the first or last stop is no limit at all, so it reports null. */
export function PriceFilter({ stops, min, max, onChange }: { stops: number[]; min: number | null; max: number | null; onChange: (min: number | null, max: number | null) => void }) {
  const last = stops.length - 1, top = stops[last];
  const nearest = (v: number) => stops.reduce((best, s, i) => (Math.abs(s - v) < Math.abs(stops[best] - v) ? i : best), 0);
  const lo = min == null ? 0 : nearest(min);
  const hi = max == null ? last : nearest(max);

  const set = (a: number | null, b: number | null) => {
    if (a != null && b != null && a > b) [a, b] = [b, a]; // typed the wrong way round
    onChange(a ? Math.min(a, top) : null, b != null && b < top ? b : null);
  };
  const onLine = useRef(false); // did this press start on the line itself? Letting go of a handle over the line is not a tap on it
  // The handles never cross
  const setLo = (i: number) => set(stops[Math.max(0, Math.min(i, hi - 1))], max);
  const setHi = (i: number) => set(min, stops[Math.min(last, Math.max(i, lo + 1))]);

  return (
    <div>
      <div
        className="price-range"
        onPointerDown={(e) => { onLine.current = e.target === e.currentTarget; }}
        onClick={(e) => { // a tap on the line brings the closer handle there
          if (!onLine.current || e.target !== e.currentTarget) return;
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left - 11) / (r.width - 22)) * last);
          if (Math.abs(i - lo) < Math.abs(i - hi)) setLo(i); else setHi(i);
        }}
      >
        <span aria-hidden className="price-track"><span style={{ left: `${(lo / last) * 100}%`, right: `${100 - (hi / last) * 100}%` }} /></span>
        {/* Near the right end the lower handle goes on top, or it could get stuck under the other one */}
        <input type="range" min={0} max={last} value={lo} onChange={(e) => setLo(Number(e.target.value))} aria-label="Lowest price" aria-valuetext={`₹${rupees(min ?? 0)}`} style={{ zIndex: lo > last / 2 ? 2 : 1 }} />
        <input type="range" min={0} max={last} value={hi} onChange={(e) => setHi(Number(e.target.value))} aria-label="Highest price" aria-valuetext={`₹${rupees(max ?? top)}`} style={{ zIndex: 1 }} />
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <PriceBox label="Min" name="Minimum price" value={min ?? 0} onCommit={(n) => set(n, max)} />
        <span aria-hidden className="h-px w-2 shrink-0 bg-[var(--mute)]" />
        <PriceBox label="Max" name="Maximum price" value={max ?? top} onCommit={(n) => set(min, n)} />
      </div>
    </div>
  );
}
