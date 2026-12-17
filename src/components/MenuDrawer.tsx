"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type MenuItem = { href: string; label: string; icon: string; badge?: number };

// The "⋮" button: opens a side panel with every page of the site.
export function MenuDrawer({ items, name, signOut }: { items: MenuItem[]; name: string; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={button}
        onClick={() => setOpen(true)}
        aria-label="תפריט"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="grid h-11 w-11 place-items-center rounded-xl text-2xl font-bold text-slate-700 hover:bg-white/70"
      >
        ⋮
      </button>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="תפריט ראשי">
          <button aria-label="סגירה" tabIndex={-1} onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
          <div ref={panel} className="absolute inset-y-0 end-0 flex w-72 max-w-[85vw] animate-fade-up flex-col gap-1 overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3">
              <span className="font-extrabold">שלום {name} 👋</span>
              <button onClick={() => setOpen(false)} aria-label="סגירת התפריט" className="grid h-10 w-10 place-items-center rounded-xl text-xl hover:bg-slate-100">✕</button>
            </div>
            {items.map((i) => (
              <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-lg font-semibold text-slate-700 hover:bg-violet-50">
                <span className="w-7 text-center text-xl" aria-hidden>{i.icon}</span>
                <span className="flex-1">{i.label}</span>
                {!!i.badge && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-fuchsia-600 px-1.5 text-xs font-bold text-white">{i.badge}</span>}
              </Link>
            ))}
            <form action={signOut} className="mt-auto pt-4">
              <button className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-semibold text-slate-700 hover:bg-slate-50">יציאה</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
