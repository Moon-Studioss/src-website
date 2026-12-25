"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { codeTail } from "@/lib/code";

// One box for both kinds of code (lib/code.ts). "SRC-" is already typed; pasting a whole code works too.
function StatusForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromLink = codeTail(searchParams.get("code") ?? "");
  const [code, setCode] = useState(fromLink);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) {
      setError("Type the part of your code after SRC-");
      return;
    }
    router.push(`/status/SRC-${code}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label htmlFor="code" className="text-sm font-semibold text-[var(--ink)]">Your code</label>
      <div className="flex items-center h-16 rounded-2xl border-2 border-[var(--ink)] bg-white px-4 focus-within:ring-4 focus-within:ring-[var(--hi-soft)]">
        <span className="mono text-xl min-[375px]:text-2xl font-bold text-[var(--mute)] select-none">SRC-</span>
        <input
          id="code"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={code}
          onChange={(e) => {
            setCode(codeTail(e.target.value));
            setError("");
          }}
          placeholder="ORD-7K2M9P"
          maxLength={24}
          className="mono flex-1 min-w-0 bg-transparent text-xl min-[375px]:text-2xl font-bold tracking-[0.06em] text-[var(--ink)] outline-none placeholder:text-[var(--rule)]"
          aria-describedby={error ? "code-error" : "code-hint"}
        />
      </div>
      {error ? (
        <p id="code-error" className="text-sm font-medium text-[var(--flag)]">{error}</p>
      ) : (
        <p id="code-hint" className="text-sm text-[var(--mute)]">Orders start with SRC-ORD and projects with SRC-PRJ.</p>
      )}
      <button type="submit" className="press h-12 rounded-full bg-[var(--ink)] text-white font-semibold">
        Track
      </button>
    </form>
  );
}

export default function StatusIndexPage() {
  return (
    <div className="min-h-screen bg-[var(--paper)] grid-texture-faint">
      <div className="max-w-md mx-auto px-4 pt-8 md:pt-16 pb-16">
        <h1 className="font-display text-4xl font-extrabold text-[var(--ink)]">Track your order or project</h1>
        <p className="mt-2 mb-8 text-[var(--mute)]">Enter your code to see which stage it is at.</p>
        <Suspense fallback={<div className="text-sm text-[var(--mute)]">Loading…</div>}>
          <StatusForm />
        </Suspense>
      </div>
    </div>
  );
}
