"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TAB_KEY } from "@/components/TabIdentity";

export type MenuItem = { href: string; label: string; icon: string; badge?: number };

// The "⋮" button: opens a side panel with every page of the site.
export type OtherAccount = { id: number; name: string; role: string };

export function MenuDrawer({ items, name, signOut, others, switchAccount }: { items: MenuItem[]; name: string; signOut: () => Promise<void>; others: OtherAccount[]; switchAccount: (id: number) => Promise<void> }) {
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
            <div className="mt-3 border-t border-slate-200 pt-3">
              <p className="px-3 pb-1 text-sm font-bold text-slate-500">החלפת משתמש</p>
              {others.map((o) => (
                <form key={o.id} action={switchAccount.bind(null, o.id)} onSubmit={() => sessionStorage.setItem(TAB_KEY, String(o.id))}>
                  <button className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start text-lg font-semibold text-slate-700 hover:bg-violet-50">
                    <span className="w-7 text-center text-xl" aria-hidden>{o.role === "provider" ? "🧑‍🏫" : "🎓"}</span>
                    <span className="flex-1">{o.name} <span className="text-sm font-normal text-slate-500">({o.role === "provider" ? "נותן שירות" : "לקוח"})</span></span>
                  </button>
                </form>
              ))}
              <Link href="/signin?add=1" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-lg font-semibold text-violet-700 hover:bg-violet-50">
                <span className="w-7 text-center text-xl" aria-hidden>➕</span>
                <span>הוספת משתמש נוסף</span>
              </Link>
            </div>
            <button
              type="button"
              onClick={() => {
                const on = document.documentElement.classList.toggle("dark");
                try { localStorage.setItem("nm_theme", on ? "dark" : "light"); } catch {}
              }}
              className="mt-2 flex items-center gap-3 rounded-2xl px-3 py-2.5 text-start text-lg font-semibold text-slate-700 hover:bg-violet-50"
            >
              <span className="w-7 text-center text-xl" aria-hidden>🌓</span>
              <span>מצב כהה / בהיר</span>
            </button>
            <form action={signOut} onSubmit={() => sessionStorage.removeItem(TAB_KEY)} className="mt-auto pt-4">
              <button className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-semibold text-slate-700 hover:bg-slate-50">יציאה</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
