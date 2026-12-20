import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isBusiness } from "@/lib/jobs";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listBookings, todayIsrael } from "@/lib/bookings";
import { getProvider } from "@/lib/providers";
import { DoneForm } from "@/app/homework/forms";
import { listHomework } from "@/lib/homework";
import { categoryById, str } from "@/lib/survey";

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
  if (user.role === "provider" && (await isBusiness(user.id))) redirect("/jobs/mine");
  const bookings = await listBookings(user.id, user.role);
  const today = todayIsrael();
  const isProvider = user.role === "provider";
  const priceOf = (b: (typeof bookings)[number]) => Number(str(b.providerAnswers, "price")) || 0;
  const subjectOf = (b: (typeof bookings)[number]) => categoryById(str(b.providerAnswers, "profession"))?.label ?? "שיעור";
  const homework = await listHomework(user.id, user.role);

  type Row = { date: string; who: string; subject: string; amount: number; status: "completed" | "upcoming"; paid: boolean };
  let rows: Row[] = bookings
    .filter((b) => b.status === "completed" || ((b.status === "accepted" || b.status === "pending") && b.date >= today))
    .map((b) => ({ date: b.date, who: isProvider ? b.customerName : b.providerName, subject: subjectOf(b), amount: priceOf(b), status: b.status === "completed" ? "completed" : "upcoming", paid: b.paid }));
  let hwAvg = homework.filter((h) => h.difficulty).length
    ? homework.reduce((n, h) => n + (h.difficulty ?? 0), 0) / homework.filter((h) => h.difficulty).length
    : null;

  // No activity yet: realistic sample data, clearly labeled, so the dashboard can be demonstrated.
  const sample = !rows.some((r) => r.status === "completed");
  const realUpcoming = rows;
  if (sample) {
    const ago = (days: number) => new Date(Date.parse(`${today}T12:00:00Z`) - days * 86400000).toISOString().slice(0, 10);
    const names = isProvider ? ["נועה כהן", "איתי לוי", "מיה רוזן", "דניאל אברהם", "יובל שמש", "תמר ברק"] : ["דנה אלון (מתמטיקה)", "אורי ביטון (אנגלית)", "רוני פרץ (כדורגל)"];
    const subjects = isProvider ? ["מתמטיקה 5 יחידות", "מתמטיקה 4 יחידות", "פיזיקה", "מתמטיקה 5 יחידות", "אנגלית", "פיזיקה"] : ["מתמטיקה", "אנגלית", "אימון כדורגל"];
    const prices = isProvider ? [90, 90, 110, 90, 80, 110] : [90, 80, 120];
    const gaps = isProvider ? [3, 9, 17, 31, 48, 75] : [4, 20, 52];
    rows = names.map((n, i) => ({ date: ago(gaps[i]), who: n.replace(/ \(.*\)/, ""), subject: subjects[i], amount: prices[i], status: "completed" as const, paid: true }));
    if (realUpcoming.length === 0) rows.push({ date: new Date(Date.parse(`${today}T12:00:00Z`) + 2 * 86400000).toISOString().slice(0, 10), who: isProvider ? "נועה כהן" : "דנה אלון", subject: isProvider ? "מתמטיקה 5 יחידות" : "מתמטיקה", amount: 90, status: "upcoming", paid: false });
    rows.push(...realUpcoming);
    hwAvg = hwAvg ?? (isProvider ? 2.8 : null);
  }
  const sampleHomework = [
    { title: "תרגילי משוואות עמוד 42", who: isProvider ? "נועה כהן" : "דנה אלון", due: "להגשה בעוד יומיים", done: false, level: 0 },
    { title: "סיכום פרק 3 והכנה לבוחן", who: isProvider ? "איתי לוי" : "דנה אלון", due: "הוגש בשבוע שעבר", done: true, level: 4 },
    { title: "10 שאלות חזרה", who: isProvider ? "מיה רוזן" : "אורי ביטון", due: "הוגש לפני שבועיים", done: true, level: 2 },
  ];
  const done = rows.filter((r) => r.status === "completed");
  const upcoming = rows.filter((r) => r.status === "upcoming").sort((a, b) => a.date.localeCompare(b.date));
  const money = done.filter((r) => r.paid).reduce((n, r) => n + r.amount, 0);

  // Last 6 months, money (providers) or number of lessons (customers).
  const months: { key: string; value: number }[] = [];
  const base = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(base);
    dt.setUTCMonth(dt.getUTCMonth() - i);
    months.push({ key: dt.toISOString().slice(0, 7), value: 0 });
  }
  for (const r of done) {
    const m = months.find((x) => x.key === r.date.slice(0, 7));
    if (m && r.paid) m.value += isProvider ? r.amount : 1;
  }
  const max = Math.max(1, ...months.map((m) => m.value));
  const me = isProvider ? await getProvider(user.id) : null;
  const pending = sample ? 2 : bookings.filter((b) => b.status === "pending").length;
  const people = new Set(done.map((r) => r.who)).size;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">📊 {isProvider ? "לוח בקרה עסקי" : "הפעילות שלי"}</h1>
        {sample && (
          <p role="note" className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 font-medium text-amber-800">📌 אלה נתוני דוגמה להמחשה. ברגע שתהיה לכם פעילות אמיתית, היא תחליף אותם.</p>
        )}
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
            <Stat label="דירוג ממוצע" value={me.reviewCount ? `★ ${me.avgRating.toFixed(1)}` : sample ? "★ 4.8" : "אין עדיין"} emoji="⭐" tone="bg-yellow-100" />
            <Stat label="ביקורות" value={String(me.reviewCount || (sample ? 5 : 0))} emoji="💬" tone="bg-pink-100" />
            <Stat label="לקוחות שונים" value={String(people)} emoji="👥" tone="bg-indigo-100" />
            {hwAvg !== null && <Stat label="קושי ממוצע בשיעורי בית" value={`${hwAvg.toFixed(1)} / 5`} emoji="📚" tone="bg-orange-100" />}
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
          <h2 className="text-xl font-bold">{isProvider ? "תשלומים ופעילות אחרונה" : "מי קיבל ממני תשלום"}</h2>
          <div className="mt-3 overflow-x-auto rounded-3xl border border-white bg-white/80 shadow-lg shadow-violet-500/5">
            <table className="w-full min-w-[520px] text-start">
              <thead className="text-sm text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">תאריך</th>
                  <th className="px-4 py-3 text-start font-semibold">{isProvider ? "תלמיד" : "מורה"}</th>
                  <th className="px-4 py-3 text-start font-semibold">על מה</th>
                  <th className="px-4 py-3 text-start font-semibold">סכום</th>
                  <th className="px-4 py-3 text-start font-semibold">סטטוס</th>
                </tr>
              </thead>
              <tbody>
                {[...rows].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((r, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="px-4 py-3">{r.date}</td>
                    <td className="px-4 py-3 font-semibold">{r.who}</td>
                    <td className="px-4 py-3">{r.subject}</td>
                    <td className="px-4 py-3">₪{r.amount}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${r.status === "completed" && r.paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {r.status === "completed" ? (r.paid ? "שולם" : "ממתין לתשלום") : "בקרוב"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-xl font-bold">📚 שיעורי בית</h2>
            <Link href="/homework" className="font-semibold text-violet-600 hover:underline">לכל המשימות ←</Link>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {homework.length > 0
              ? homework.slice(0, 4).map((h) => (
                  <article key={h.id} className="rounded-3xl border border-white bg-white/80 p-4 shadow">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">{h.title}</p>
                        <p className="text-sm text-slate-500">{isProvider ? `לתלמיד: ${h.studentName}` : `ממורה: ${h.providerName}`}{h.dueDate ? ` · עד ${h.dueDate}` : ""}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${h.doneAt ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {h.doneAt ? `הושלם · קושי ${h.difficulty}/5` : "ממתין"}
                      </span>
                    </div>
                    {!isProvider && !h.doneAt && <DoneForm id={h.id} />}
                  </article>
                ))
              : sampleHomework.map((h, i) => (
                  <article key={i} className="rounded-3xl border border-white bg-white/80 p-4 shadow">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">{h.title}</p>
                        <p className="text-sm text-slate-500">{isProvider ? `לתלמיד: ${h.who}` : `ממורה: ${h.who}`} · {h.due}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${h.done ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {h.done ? `הושלם · קושי ${h.level}/5` : "ממתין"}
                      </span>
                    </div>
                    {!h.done && !isProvider && (
                      <div className="mt-3 flex items-center gap-2 text-sm text-slate-500" aria-hidden>
                        כמה היה קשה?
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span key={n} className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white font-bold">{n}</span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
          </div>
          {homework.length === 0 && <p className="mt-2 text-sm text-slate-500">דוגמה להמחשה. משימות אמיתיות יופיעו כאן כשמורה ייתן שיעורי בית.</p>}
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold">הקרובים</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 rounded-3xl bg-white/70 p-6 text-slate-500">אין שיעורים קרובים. <Link href="/search" className="font-semibold text-violet-600">מצאו נותן שירות ←</Link></p>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {upcoming.slice(0, 6).map((r, i) => (
                <Link key={i} href="/bookings" className="flex items-center justify-between rounded-3xl border border-white bg-white/80 p-4 shadow">
                  <span className="font-semibold">{r.who} · {r.subject}</span>
                  <span className="text-slate-500">{r.date}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
