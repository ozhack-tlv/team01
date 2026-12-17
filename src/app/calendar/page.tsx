import Link from "next/link";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listBookings, statusLabel, todayIsrael, type BookingRow } from "@/lib/bookings";

export default function CalendarPage(props: PageProps<"/calendar">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </Shell>
  );
}

const color: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  accepted: "bg-emerald-100 text-emerald-800",
  completed: "bg-violet-100 text-violet-800",
  declined: "bg-slate-100 text-slate-500",
  cancelled: "bg-slate-100 text-slate-500",
};

function shift(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function Content({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requireUser();
  const today = todayIsrael();
  const q = (await searchParams).m;
  const month = q && /^\d{4}-\d{2}$/.test(q) ? q : today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const bookings = (await listBookings(user.id, user.role)).filter((b) => b.date.startsWith(month));
  const byDay = new Map<string, BookingRow[]>();
  for (const b of bookings) byDay.set(b.date, [...(byDay.get(b.date) ?? []), b]);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const blanks = first.getUTCDay(); // Sunday first, matching the Hebrew week
  const title = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const names = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🗓️ היומן שלי</h1>
        <div className="mt-5 flex items-center justify-between">
          <Link href={`/calendar?m=${shift(month, -1)}`} className="rounded-xl bg-white/80 px-4 py-2 font-semibold shadow hover:bg-violet-50">→ חודש קודם</Link>
          <h2 className="text-xl font-bold">{title}</h2>
          <Link href={`/calendar?m=${shift(month, 1)}`} className="rounded-xl bg-white/80 px-4 py-2 font-semibold shadow hover:bg-violet-50">חודש הבא ←</Link>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-sm font-semibold text-slate-500">
          {names.map((n) => <div key={n}>{n}</div>)}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {Array.from({ length: blanks }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, "0")}`;
            const list = byDay.get(date) ?? [];
            return (
              <div key={date} className={`min-h-20 rounded-2xl p-1.5 text-start ${date === today ? "bg-violet-100 ring-2 ring-violet-400" : "bg-white/80"}`}>
                <div className="text-xs font-bold text-slate-500">{i + 1}</div>
                {list.slice(0, 2).map((b) => (
                  <div key={b.id} className={`mt-1 truncate rounded-lg px-1 py-0.5 text-[11px] font-semibold ${color[b.status]}`}>{b.slot}</div>
                ))}
                {list.length > 2 && <div className="mt-1 text-[11px] text-slate-500">+{list.length - 2}</div>}
              </div>
            );
          })}
        </div>
        <h2 className="mt-8 text-xl font-bold">הזמנות החודש</h2>
        {bookings.length === 0 ? (
          <p className="mt-3 rounded-3xl bg-white/70 p-6 text-center text-slate-500">אין הזמנות בחודש הזה.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {bookings.map((b) => (
              <li key={b.id}>
                <Link href="/bookings" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/85 p-4 shadow hover:shadow-lg">
                  <span className="font-semibold">{b.date.slice(8)}/{b.date.slice(5, 7)} · {b.slot} · {user.role === "provider" ? b.customerName : b.providerName}</span>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${color[b.status]}`}>{statusLabel[b.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
