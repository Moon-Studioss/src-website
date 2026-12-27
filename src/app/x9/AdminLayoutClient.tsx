"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminLogout } from "./login/actions";
import { SettingsModal } from "@/components/SettingsModal";
import { ClipboardList, FolderKanban, Hammer, Store, LogOut, Sun } from "lucide-react";
import { PrintIcon } from "@/components/PrintIcon";

const TABS = [
  { href: "/x9/today", label: "Today", icon: Sun },
  { href: "/x9", label: "To Build", icon: Hammer }, // student requests
  { href: "/x9/orders", label: "Orders", icon: ClipboardList },
  { href: "/x9/store", label: "Store", icon: Store },
  { href: "/x9/3d-print", label: "3D Print", icon: PrintIcon },
  { href: "/x9/projects", label: "Project", icon: FolderKanban }, // "Projects we've built" on the home page
];

// Work waiting on a tab. Asked again on every page change, after every saved change (new `children`) and when he comes back to the window.
function useWaiting(pathname: string, children: React.ReactNode) {
  const [waiting, setWaiting] = useState<Record<string, number>>({});
  useEffect(() => {
    if (pathname === "/x9/login") return;
    let old = false;
    const ask = () => fetch("/x9/waiting").then((r) => (r.ok ? r.json() : null)).then((w) => { if (w && !old) setWaiting(w); }).catch(() => {}); // no count is fine
    ask();
    window.addEventListener("focus", ask);
    return () => { old = true; window.removeEventListener("focus", ask); };
  }, [pathname, children]);
  return waiting;
}

function Badge({ n, className = "" }: { n?: number; className?: string }) {
  if (!n) return null;
  return <span className={`grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#B42318] px-1 text-[11px] font-bold leading-none text-white tabular-nums ${className}`}>{n > 99 ? "99+" : n}<span className="sr-only"> waiting</span></span>;
}

export function AdminLayoutClient({ children, storageWidget }: { children: React.ReactNode, storageWidget?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const waiting = useWaiting(pathname, children);

  if (pathname === "/x9/login") {
    return <div className="admin-theme">{children}</div>;
  }

  // A single request (/x9/<id>) belongs to "To Build"
  const current = TABS.find((t) => t.href !== "/x9" && pathname.startsWith(t.href))?.href ?? "/x9";

  const handleLogout = async () => {
    await adminLogout();
    router.push("/x9/login");
  };

  return (
    <div className="admin-theme min-h-screen bg-[var(--paper-2)]">
      <header className="print:hidden bg-white border-b sticky top-0 z-10" style={{ borderColor: "var(--rule)" }}>
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between relative">
          <div className="flex items-center z-10">
            <Link href="/x9/today" className="font-bold text-[var(--ink)] tracking-tight text-lg">
              <span className="bg-[var(--hi)] px-1.5 py-0.5 rounded-md">SRC</span><span className="hidden sm:inline font-normal ml-1"> Dashboard</span>
            </Link>
          </div>
          
          <nav className="hidden lg:flex items-center gap-4 text-sm mx-auto">
            {TABS.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={href === current ? "page" : undefined} className={`font-medium whitespace-nowrap transition-colors pb-0.5 border-b-2 ${href === current ? "border-[var(--hi)] text-[var(--ink)]" : "border-transparent text-[var(--mute)] hover:text-[var(--ink)]"}`}>
                <span className="inline-flex items-center gap-1.5">{label}<Badge n={waiting[href]} /></span>
              </Link>
            ))}
          </nav>

          <div className="flex items-center z-10 gap-2 sm:gap-3">
            <div className="hidden lg:block">
              <SettingsModal />
            </div>
            {storageWidget}
            <button 
              onClick={handleLogout}
              className="hidden lg:block press text-sm font-semibold text-[var(--ink)] bg-[var(--hi-soft)] hover:bg-[var(--hi)] rounded-full px-4 py-1.5 ml-1"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6">
        {children}
      </main>
      {/* Phone and tablet dock, same idea as the landing page's bottom bar. The top bar only has room for the tabs from lg up */}
      <div className="lg:hidden print:hidden" style={{ height: "calc(var(--tab-h) + env(safe-area-inset-bottom, 0px))" }} />
      <nav aria-label="Admin" className="lg:hidden print:hidden fixed left-0 right-0 bottom-0 z-40 bg-white border-t" style={{ borderColor: "var(--rule)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        <ul className="flex items-end" style={{ height: "var(--tab-h)" }}>
          {TABS.map(({ href, label, icon: Icon }) => { const active = href === current; return (
            <li key={label} className="flex-1 h-full">
              <Link href={href} aria-current={active ? "page" : undefined} className="press flex flex-col items-center justify-end gap-1 pb-2 h-full w-full text-[11px] font-medium" style={{ color: active ? "var(--ink)" : "var(--mute)" }}>
                <span className="relative grid place-items-center" style={{ width: 34, height: 34 }}><Icon size={20} strokeWidth={active ? 2.4 : 2} /><Badge n={waiting[href]} className="absolute -right-1 -top-0.5" /></span>
                <span className={active ? "hl font-semibold" : ""}>{label}</span>
              </Link>
            </li>
          ); })}
          <li className="flex-1 h-full"><SettingsModal mode="tab" /></li>
          <li className="flex-1 h-full">
            <button onClick={handleLogout} className="press flex flex-col items-center justify-end gap-1 pb-2 h-full w-full text-[11px] font-medium text-[var(--mute)]">
              <span className="grid place-items-center" style={{ width: 34, height: 34 }}><LogOut size={20} /></span>
              Logout
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
