import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { btnGhost, Shell } from "@/components/nearme";
import { AppHeader, VerifiedBadge } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { applicationLabel, applicationStatus, businessVisible, getJob, REPORT_LIMIT } from "@/lib/jobs";
import { getAnswers } from "@/lib/providers";
import { str } from "@/lib/survey";
import { reportJob, setJobStatus } from "../actions";
import { ApplyForm } from "../forms";

export default function JobPage(props: PageProps<"/jobs/[id]">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <JobContent params={props.params} />
      </Suspense>
    </Shell>
  );
}

async function JobContent({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const job = await getJob(Number(id));
  if (!job) notFound();
  const owner = user.id === job.businessId;
  if (!owner && !user.isAdmin && !(await businessVisible(job.businessId))) notFound();
  const jobReports = (await sql`select count(*)::int as n from job_reports where job_id = ${job.id}`)[0].n as number;
  if (!owner && !user.isAdmin && jobReports >= REPORT_LIMIT) notFound();
  const age = user.role === "customer" ? Number(str(await getAnswers(user.id), "age")) || 0 : 0;
  const needsConsent = user.role === "customer" && age < 18;
  const status = user.role === "customer" ? await applicationStatus(job.id, user.id) : null;
  const reported = user.role === "customer" ? (await sql`select 1 from job_reports where job_id = ${job.id} and reporter_id = ${user.id}`).length > 0 : false;
  const tooYoung = user.role === "customer" && age < job.minAge;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <Link href={owner ? "/jobs/mine" : "/jobs"} className="text-sm font-semibold text-violet-600 hover:underline">← חזרה</Link>
        <div className="mt-3 rounded-3xl border border-white bg-white/80 p-6 shadow-xl shadow-violet-500/10 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-extrabold">{job.title}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-slate-600">
                <Link href={`/jobs/b/${job.businessId}`} className="font-semibold text-violet-700 hover:underline">{job.businessName}</Link>
                {job.businessType && <span>· {job.businessType}</span>}
                {job.verified ? <VerifiedBadge /> : <span className="text-xs text-slate-400">עסק שלא אומת עדיין</span>}
              </p>
            </div>
            <span className="rounded-2xl bg-emerald-50 px-4 py-2 text-2xl font-extrabold text-emerald-700">{job.pay > 0 ? `₪${job.pay}/שעה` : "לפי הסכמה"}</span>
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <Fact k="גיל מינימום" v={`${job.minAge}+`} />
            <Fact k="מיקום" v={[job.city, job.neighborhood].filter(Boolean).join(", ") || "לא צוין"} />
            <Fact k="ימים" v={job.days || "לפי תיאום"} />
            <Fact k="שעות" v={job.hours || "לפי תיאום"} />
            <Fact k="משרות פתוחות" v={String(job.openings)} />
            <Fact k="סטטוס" v={job.status === "open" ? "פתוחה" : "סגורה"} />
          </dl>
          {job.description && <p className="mt-5 whitespace-pre-line leading-8 text-slate-700">{job.description}</p>}

          <div className="mt-8 border-t border-slate-200 pt-6">
            {owner ? (
              <div className="flex flex-wrap gap-3">
                <Link href={`/jobs/${job.id}/applicants`} className={btnGhost}>👥 מועמדים ({job.applicants})</Link>
                <form action={setJobStatus}>
                  <input type="hidden" name="id" value={job.id} />
                  <input type="hidden" name="status" value={job.status === "open" ? "closed" : "open"} />
                  <button className={btnGhost}>{job.status === "open" ? "סגירת המשרה" : "פתיחה מחדש"}</button>
                </form>
              </div>
            ) : user.role !== "customer" ? (
              <p className="text-slate-500">רק לקוחות (תלמידים) יכולים להגיש מועמדות.</p>
            ) : status ? (
              <p className="rounded-2xl bg-violet-50 p-4 font-semibold text-violet-700">המועמדות שלך: {applicationLabel[status]}</p>
            ) : job.status !== "open" ? (
              <p className="text-slate-500">המשרה נסגרה.</p>
            ) : tooYoung ? (
              <p className="rounded-2xl bg-rose-50 p-4 font-semibold text-rose-700">המשרה מיועדת לגיל {job.minAge} ומעלה.</p>
            ) : (
              <ApplyForm jobId={job.id} needsConsent={needsConsent} />
            )}
          </div>
          {user.role === "customer" && (
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
              <Link href={`/chat/${job.businessId}`} className="font-semibold text-violet-600 hover:underline">💬 שאלה לעסק</Link>
              {reported ? (
                <span className="text-slate-400">דיווחתם על המשרה, תודה.</span>
              ) : (
                <form action={reportJob}>
                  <input type="hidden" name="id" value={job.id} />
                  <button className="text-slate-500 hover:text-rose-600 hover:underline">🚩 דיווח על משרה</button>
                </form>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-4 py-3">
      <dt className="text-xs text-slate-500">{k}</dt>
      <dd className="font-bold">{v}</dd>
    </div>
  );
}
