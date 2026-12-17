import Link from "next/link";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listBookings, todayIsrael } from "@/lib/bookings";
import { getProvider } from "@/lib/providers";
import { str } from "@/lib/survey";

export default function DashboardPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content />
      </Suspense>
    </Shell>
  );
}

function Stat({ label, value, emoji, tone }: { label: string; value: string; emoji: string; tone: string }) {
  return (
    <div className="rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5">
      <div className={`grid h-11 w-11 place-items-center rounded-2xl text-2xl ${tone}`}>{emoji}</div>
      <div className="mt-3 text-3xl font-extrabold">{value}</div>
      <div className="text-slate-500">{label}</div>
    </div>
  );
}

const monthName = (key: string) => new Intl.DateTimeFormat("he-IL", { month: "short" }).format(new Date(`${key}-01T12:00:00Z`));

async function Content() {
  const user = await requireUser();
  const bookings = await listBookings(user.id, user.role);
  const today = todayIsrael();
  const isProvider = user.role === "provider";
  const priceOf = (b: (typeof bookings)[number]) => Number(str(b.providerAnswers, "price")) || 0;
  const done = bookings.filter((b) => b.status === "completed");
  const upcoming = bookings.filter((b) => (b.status === "accepted" || b.status === "pending") && b.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const money = done.reduce((n, b) => n + priceOf(b), 0);

  // Last 6 months, money (providers) or number of lessons (customers).
  const months: { key: string; value: number }[] = [];
  const base = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(base);
    d.setUTCMonth(d.getUTCMonth() - i);
    months.push({ key: d.toISOString().slice(0, 7), value: 0 });
  }
  for (const b of done) {
    const m = months.find((x) => x.key === b.date.slice(0, 7));
    if (m) m.value += isProvider ? priceOf(b) : 1;
  }
  const max = Math.max(1, ...months.map((m) => m.value));
  const me = isProvider ? await getProvider(user.id) : null;
  const pending = bookings.filter((b) => b.status === "pending").length;
  const people = new Set(done.map((b) => (isProvider ? b.customerId : b.providerId))).size;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">📊 {isProvider ? "לוח בקרה עסקי" : "הפעילות שלי"}</h1>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {isProvider ? (
            <>
              <Stat label="הכנסה מצטברת" value={`₪${money}`} emoji="💰" tone="bg-emerald-100" />
              <Stat label="שיעורים שהושלמו" value={String(done.length)} emoji="✅" tone="bg-violet-100" />
              <Stat label="ממתינים לאישור" value={String(pending)} emoji="⏳" tone="bg-amber-100" />
              <Stat label="ציון אמון" value={me ? String(me.trust.score) : "-"} emoji="🛡️" tone="bg-sky-100" />
            </>
          ) : (
            <>
              <Stat label="שיעורים שהושלמו" value={String(done.length)} emoji="✅" tone="bg-violet-100" />
              <Stat label="הוצאתי עד היום" value={`₪${money}`} emoji="💸" tone="bg-emerald-100" />
              <Stat label="שיעורים קרובים" value={String(upcoming.length)} emoji="📅" tone="bg-amber-100" />
              <Stat label="נותני שירות שניסיתי" value={String(people)} emoji="🤝" tone="bg-sky-100" />
            </>
          )}
        </div>
        {isProvider && me && (
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Stat label="דירוג ממוצע" value={me.reviewCount ? `★ ${me.avgRating.toFixed(1)}` : "אין עדיין"} emoji="⭐" tone="bg-yellow-100" />
            <Stat label="ביקורות" value={String(me.reviewCount)} emoji="💬" tone="bg-pink-100" />
            <Stat label="לקוחות שונים" value={String(people)} emoji="👥" tone="bg-indigo-100" />
          </div>
        )}

        <section className="mt-8 rounded-3xl border border-white bg-white/80 p-6 shadow-lg shadow-violet-500/5">
          <h2 className="text-xl font-bold">{isProvider ? "הכנסות ב-6 החודשים האחרונים (₪)" : "שיעורים ב-6 החודשים האחרונים"}</h2>
          <div className="mt-6 flex h-52 items-end gap-3">
            {months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-sm font-semibold text-slate-600">{m.value || ""}</span>
                <div className="w-full rounded-t-xl bg-gradient-to-t from-indigo-600 to-fuchsia-500" style={{ height: `${Math.max(4, (m.value / max) * 150)}px`, opacity: m.value ? 1 : 0.2 }} />
                <span className="text-sm text-slate-500">{monthName(m.key)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold">הקרובים</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 rounded-3xl bg-white/70 p-6 text-slate-500">אין שיעורים קרובים. <Link href="/search" className="font-semibold text-violet-600">מצאו נותן שירות ←</Link></p>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {upcoming.slice(0, 6).map((b) => (
                <Link key={b.id} href="/bookings" className="flex items-center justify-between rounded-3xl border border-white bg-white/80 p-4 shadow">
                  <span className="font-semibold">{isProvider ? b.customerName : b.providerName}</span>
                  <span className="text-slate-500">{b.date} · {b.slot}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
