import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { btnPrimary, Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { getBusiness, jobsOf } from "@/lib/jobs";
import { setJobStatus } from "../actions";

export default function MyJobsPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content />
      </Suspense>
    </Shell>
  );
}

async function Content() {
  const user = await requireUser();
  const biz = user.role === "provider" ? await getBusiness(user.id) : null;
  if (!biz) redirect(user.role === "customer" ? "/jobs" : "/home");
  const jobs = await jobsOf(user.id);
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <p className="font-medium text-violet-600">{biz.name}</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">💼 המשרות שלי</h1>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/jobs/new" className={btnPrimary}>＋ מודעת דרושים חדשה</Link>
          <Link href="/studio" className="inline-flex items-center rounded-2xl border border-slate-200 bg-white/80 px-6 py-4 font-semibold">🎬 סרטון לעסק</Link>
          <Link href={`/jobs/b/${user.id}`} className="inline-flex items-center rounded-2xl border border-slate-200 bg-white/80 px-6 py-4 font-semibold">דף העסק</Link>
        </div>
        <div className="mt-8 grid gap-4">
          {jobs.map((j) => (
            <article key={j.id} className="rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/jobs/${j.id}`} className="text-xl font-extrabold hover:underline">{j.title}</Link>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${j.status === "open" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{j.status === "open" ? "פתוחה" : "סגורה"}</span>
              </div>
              <p className="mt-1 text-sm text-slate-500">מגיל {j.minAge} · ₪{j.pay} לשעה · {j.openings} משרות</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link href={`/jobs/${j.id}/applicants`} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white">
                  👥 מועמדים ({j.applicants}){j.newApplicants > 0 ? ` · ${j.newApplicants} חדשים` : ""}
                </Link>
                <form action={setJobStatus}>
                  <input type="hidden" name="id" value={j.id} />
                  <input type="hidden" name="status" value={j.status === "open" ? "closed" : "open"} />
                  <button className="text-sm font-semibold text-slate-500 hover:underline">{j.status === "open" ? "סגירה" : "פתיחה מחדש"}</button>
                </form>
              </div>
            </article>
          ))}
          {jobs.length === 0 && <p className="rounded-3xl bg-white/70 p-8 text-center text-slate-500">עוד לא פרסמתם משרה. לחצו על &quot;מודעת דרושים חדשה&quot;.</p>}
        </div>
      </main>
    </>
  );
}
