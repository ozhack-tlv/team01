import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { distanceKm } from "@/lib/geo";
import { applicationLabel, applicationsOf, listOpenJobs } from "@/lib/jobs";
import { getAnswers } from "@/lib/providers";
import { str } from "@/lib/survey";
import { JobCard } from "./parts";
import { legalMinimum, WAGE_VALID_FROM } from "@/lib/wage";

export default function JobsPage(props: PageProps<"/jobs">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <JobsContent searchParams={props.searchParams} />
      </Suspense>
    </Shell>
  );
}

async function JobsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  if (user.role === "provider") redirect("/jobs/mine");
  const sp = await searchParams;
  const sort = sp.sort === "pay" ? "pay" : sp.sort === "near" ? "near" : "new";
  const me = await getAnswers(user.id);
  const age = Number(str(me, "age")) || 0;
  const all = await listOpenJobs();
  const visible = all.filter((j) => age >= j.minAge);
  const hidden = all.length - visible.length;
  const withKm = visible.map((j) => ({ j, km: distanceKm(str(me, "city"), str(me, "neighborhood"), j.city, j.neighborhood) }));
  withKm.sort((a, b) => (sort === "pay" ? b.j.pay - a.j.pay : sort === "near" ? (a.km ?? 99) - (b.km ?? 99) : 0));
  const mine = await applicationsOf(user.id);
  const tab = "rounded-xl px-4 py-2 font-semibold";

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">💼 עבודות לנוער</h1>
        <p className="mt-2 max-w-2xl text-slate-500">עסקים בסביבה שמחפשים עובדים. כל עסק קובע לבד את גיל המינימום, ורואים רק משרות שמתאימות לגיל שלכם{age ? ` (${age})` : ""}.</p>

        {mine.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-extrabold">המועמדויות שלי</h2>
            <div className="mt-3 grid gap-3">
              {mine.map(({ job, status }) => <JobCard key={job.id} job={job} status={applicationLabel[status]} />)}
            </div>
          </section>
        )}

        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">משרות פתוחות ({visible.length})</h2>
            <nav aria-label="מיון" className="flex gap-1 text-sm">
              <Link href="/jobs" className={`${tab} ${sort === "new" ? "bg-violet-600 text-white" : "bg-white/70"}`}>חדשות</Link>
              <Link href="/jobs?sort=pay" className={`${tab} ${sort === "pay" ? "bg-violet-600 text-white" : "bg-white/70"}`}>שכר גבוה</Link>
              <Link href="/jobs?sort=near" className={`${tab} ${sort === "near" ? "bg-violet-600 text-white" : "bg-white/70"}`}>קרוב אלי</Link>
            </nav>
          </div>
          <div className="mt-4 grid gap-3">
            {withKm.map(({ j, km }) => <JobCard key={j.id} job={j} km={km} />)}
            {visible.length === 0 && <p className="rounded-3xl bg-white/70 p-8 text-center text-slate-500">אין כרגע משרות שמתאימות. נסו שוב בקרוב!</p>}
          </div>
          {hidden > 0 && <p className="mt-3 text-sm text-slate-500">עוד {hidden} משרות מוסתרות כי הן מיועדות לגילאים גבוהים יותר.</p>}
        </section>

        <section className="mt-10 rounded-3xl bg-amber-50 p-6 text-sm leading-7 text-amber-900">
          <h2 className="text-base font-extrabold">🛡️ לפני שמתחילים לעבוד</h2>
          <ul className="mt-2 list-disc ps-5">
            <li>עסק עם תג &quot;מאומת&quot; עבר בדיקה של הצוות. עסק בלי תג, כדאי לבדוק לפני.</li>
            <li>מתחת לגיל 18 צריך אישור הורים, וקיימות הגבלות על שעות ועל סוגי עבודה.</li>
            <li>לנוער מגיע שכר מינימום לפי גיל (מ-{WAGE_VALID_FROM}): עד 16 ₪{legalMinimum(15)}, בן/בת 16 ₪{legalMinimum(16)}, בן/בת 17 ₪{legalMinimum(17)}, מגיל 18 ₪{legalMinimum(18)} לשעה. אל תסכימו לפחות. (מידע כללי, לא ייעוץ משפטי.)</li>
            <li>נפגשים לראיון במקום ציבורי או בשיחת וידאו, ולא נותנים פרטים אישיים רגישים.</li>
            <li>משהו נראה חשוד? אפשר לדווח על משרה בדף המשרה.</li>
          </ul>
        </section>
      </main>
    </>
  );
}
