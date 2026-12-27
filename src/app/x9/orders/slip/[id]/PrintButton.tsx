"use client";

import { Printer } from "lucide-react";

export const PrintButton = () => (
  <button onClick={() => window.print()} className="press inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--hi)] px-5 text-sm font-bold text-[var(--ink)]"><Printer size={16} aria-hidden /> Print</button>
);
