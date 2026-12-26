import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { BUSINESS_KIND } from "@/lib/survey";
import { clearJobReports, clearReports, closeJobAdmin, dismissReset, setSuspended, setVerified } from "./actions";
import { ResetButton } from "./ResetButton";
import { ShowPanel } from "./ShowPanel";

export default function AdminPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content />
      </Suspense>
    </Shell>
  );
}

const btn = "rounded-xl px-3 py-1.5 text-sm font-semibold";

function Hidden({ name, value }: { name: string; value: string | number }) {
  return <input type="hidden" name={name} value={value} />;
}

async function Content() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();

  const businesses = await sql`
    select u.id, u.first_name, u.last_name, u.email, u.verified, u.suspended, u.is_demo, p.answers,
      (select count(*)::int from jobs j where j.business_id = u.id and j.status = 'open') as open_jobs,
      (select count(*)::int from user_reports x where x.reported_id = u.id) as reports
    from users u join profiles p on p.user_id = u.id
    where p.answers->>'kind' = ${BUSINESS_KIND} and not u.is_demo
    order by u.verified asc, u.created_at desc limit 100`;
  const reportedJobs = await sql`
    select j.id, j.title, j.status, u.first_name, (select count(*)::int from job_reports r where r.job_id = j.id) as reports
    from jobs j join users u on u.id = j.business_id
    where exists (select 1 from job_reports r where r.job_id = j.id) order by reports desc limit 50`;
  const reportedUsers = await sql`
    select u.id, u.first_name, u.last_name, u.role, u.suspended, count(x.id)::int as reports,
      string_agg(nullif(x.reason, ''), ' | ') as reasons
    from user_reports x join users u on u.id = x.reported_id group by u.id order by reports desc limit 50`;

  const showAccounts = await sql`select username, first_name, role from users where username like 'show\\_%' and email = username || '@show.invalid' and not is_demo order by id`;
  const labelOf = (u: string) => (u === "show_student" ? "תלמידה (לקוחה)" : u === "show_teacher" ? "מורה (נותן שירות)" : "עסק שמחפש עובדים");
  const resets = await sql`
    select r.id, r.created_at, u.first_name, u.last_name, u.username, u.email, u.role
    from password_resets r join users u on u.id = r.user_id where r.handled_at is null order by r.created_at`;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🛡️ ניהול ובטיחות</h1>
        <p className="mt-2 text-slate-500">רק עסקים שאומתו מופיעים לבני נוער. לפני אימות: מתקשרים למספר שהעסק רשם ובודקים שהוא אמיתי.</p>

        <section className="mt-8">
          <h2 className="text-xl font-extrabold">🎭 חשבונות להצגה</h2>
          <ShowPanel existing={showAccounts.map((r) => ({ username: String(r.username), label: labelOf(String(r.username)) }))} />
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-extrabold">בקשות איפוס סיסמה ({resets.length})</h2>
          <p className="mt-1 text-sm text-slate-500">לפני שנותנים סיסמה זמנית, מוודאים מי מבקש (מכירים אותו או פוגשים אותו). את הסיסמה מוסרים רק לו.</p>
          <div className="mt-3 grid gap-3">
            {resets.map((r) => (
              <article key={String(r.id)} className="rounded-3xl border border-white bg-white/85 p-5">
                <p className="font-extrabold">{String(r.first_name)} {String(r.last_name)} <span dir="ltr" className="text-sm font-normal text-slate-500">@{String(r.username)} · {String(r.email)}</span></p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ResetButton resetId={Number(r.id)} />
                  <form action={dismissReset}><Hidden name="resetId" value={String(r.id)} /><button className={`${btn} bg-slate-100`}>התעלמות</button></form>
                </div>
              </article>
            ))}
            {resets.length === 0 && <p className="rounded-3xl bg-white/70 p-6 text-center text-slate-500">אין בקשות.</p>}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-extrabold">עסקים ({businesses.length})</h2>
          <div className="mt-3 grid gap-3">
            {businesses.map((b) => {
              const a = (b.answers ?? {}) as Record<string, string>;
              return (
                <article key={String(b.id)} className={`rounded-3xl border bg-white/85 p-5 ${b.verified ? "border-white" : "border-amber-300"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-extrabold">{a.bizName} <span className="text-sm font-normal text-slate-500">· {a.bizType}</span></h3>
                    <span className="flex gap-2 text-xs font-bold">
                      <span className={`rounded-full px-2.5 py-1 ${b.verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{b.verified ? "מאומת" : "ממתין לאימות"}</span>
                      {b.suspended && <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-700">מושעה</span>}
                      {Number(b.reports) > 0 && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">{String(b.reports)} דיווחים</span>}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{a.city}, {a.neighborhood} · {a.address} · 📞 {a.phone} · ✉️ {String(b.email)}</p>
                  <p className="mt-1 text-sm text-slate-500">{a.bio}</p>
                  <p className="mt-1 text-xs text-slate-500">{String(b.open_jobs)} משרות פתוחות · איש קשר: {String(b.first_name)} {String(b.last_name)} · <Link href={`/jobs/b/${b.id}`} className="font-semibold text-violet-600 hover:underline">לדף העסק</Link></p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={setVerified}><Hidden name="userId" value={String(b.id)} /><Hidden name="value" value={b.verified ? "0" : "1"} /><button className={`${btn} ${b.verified ? "bg-slate-100 text-slate-700" : "bg-emerald-600 text-white"}`}>{b.verified ? "ביטול אימות" : "✔ אימות העסק"}</button></form>
                    <form action={setSuspended}><Hidden name="userId" value={String(b.id)} /><Hidden name="value" value={b.suspended ? "0" : "1"} /><button className={`${btn} bg-rose-100 text-rose-800`}>{b.suspended ? "ביטול השעיה" : "השעיית חשבון"}</button></form>
                  </div>
                </article>
              );
            })}
            {businesses.length === 0 && <p className="rounded-3xl bg-white/70 p-6 text-center text-slate-500">אין עסקים חדשים.</p>}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-extrabold">דיווחים על משתמשים ({reportedUsers.length})</h2>
          <div className="mt-3 grid gap-3">
            {reportedUsers.map((r) => (
              <article key={String(r.id)} className="rounded-3xl border border-rose-100 bg-white/85 p-5">
                <p className="font-extrabold">{String(r.first_name)} {String(r.last_name)} <span className="text-sm font-normal text-slate-500">({r.role === "provider" ? "נותן שירות/עסק" : "לקוח"}) · {String(r.reports)} דיווחים{r.suspended ? " · מושעה" : ""}</span></p>
                {r.reasons ? <p className="mt-1 text-sm text-slate-600">{String(r.reasons)}</p> : null}
                <div className="mt-3 flex gap-2">
                  <form action={setSuspended}><Hidden name="userId" value={String(r.id)} /><Hidden name="value" value={r.suspended ? "0" : "1"} /><button className={`${btn} bg-rose-100 text-rose-800`}>{r.suspended ? "ביטול השעיה" : "השעיה"}</button></form>
                  <form action={clearReports}><Hidden name="userId" value={String(r.id)} /><button className={`${btn} bg-slate-100`}>סגירת הדיווחים (בסדר)</button></form>
                </div>
              </article>
            ))}
            {reportedUsers.length === 0 && <p className="rounded-3xl bg-white/70 p-6 text-center text-slate-500">אין דיווחים.</p>}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-extrabold">דיווחים על משרות ({reportedJobs.length})</h2>
          <div className="mt-3 grid gap-3">
            {reportedJobs.map((j) => (
              <article key={String(j.id)} className="rounded-3xl border border-rose-100 bg-white/85 p-5">
                <p className="font-extrabold"><Link href={`/jobs/${j.id}`} className="hover:underline">{String(j.title)}</Link> <span className="text-sm font-normal text-slate-500">({String(j.first_name)}) · {String(j.reports)} דיווחים · {j.status === "open" ? "פתוחה" : "סגורה"}</span></p>
                <div className="mt-3 flex gap-2">
                  <form action={closeJobAdmin}><Hidden name="jobId" value={String(j.id)} /><button className={`${btn} bg-rose-100 text-rose-800`}>סגירת המשרה</button></form>
                  <form action={clearJobReports}><Hidden name="jobId" value={String(j.id)} /><button className={`${btn} bg-slate-100`}>בסדר, למחוק דיווחים</button></form>
                </div>
              </article>
            ))}
            {reportedJobs.length === 0 && <p className="rounded-3xl bg-white/70 p-6 text-center text-slate-500">אין דיווחים.</p>}
          </div>
        </section>
      </main>
    </>
  );
}
