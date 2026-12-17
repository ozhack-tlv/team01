import Link from "next/link";

// Shared NearMe+ look: light, premium, gradient accents.

export const btnPrimary =
  "inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/40 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white/80 px-8 py-4 text-lg font-semibold text-slate-800 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md active:translate-y-0";

export const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-base text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/15";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-slate-50 via-white to-violet-50 text-slate-900">
      <div aria-hidden className="pointer-events-none absolute -top-40 start-[-10%] h-96 w-96 animate-float rounded-full bg-indigo-300/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-1/3 end-[-10%] h-96 w-96 animate-float-slow rounded-full bg-fuchsia-300/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute bottom-[-10%] start-1/3 h-80 w-80 animate-float rounded-full bg-violet-300/30 blur-3xl" />
      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  );
}

export function NearMeLogo({ size = "md" }: { size?: "md" | "xl" }) {
  return (
    <Link
      href="/"
      dir="ltr"
      className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${size === "xl" ? "text-6xl sm:text-7xl" : "text-2xl"}`}
    >
      <span
        className={`grid place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white shadow-lg shadow-violet-500/30 ${size === "xl" ? "h-16 w-16 text-3xl sm:h-20 sm:w-20 sm:text-4xl" : "h-9 w-9 text-lg"}`}
      >
        N
      </span>
      <span className="text-slate-900">
        NearMe<span className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">+</span>
      </span>
    </Link>
  );
}

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center px-5 py-10">
      <NearMeLogo />
      <div className="mt-8 w-full max-w-lg animate-fade-up rounded-3xl border border-white bg-white/80 p-6 shadow-2xl shadow-violet-500/10 backdrop-blur sm:p-10">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-2 text-slate-500">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
