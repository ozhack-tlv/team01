import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { applicantsOf, getJob } from "@/lib/jobs";
import { setApplicationStatus } from "../../actions";

const bizLabel = { new: "חדש/ה", invited: "הוזמן/ה לראיון", hired: "התקבל/ה", rejected: "נדחה/תה" } as const;

export default function ApplicantsPage(props: PageProps<"/jobs/[id]/applicants">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content params={props.params} />
      </Suspense>
    </Shell>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const job = await getJob(Number(id));
  if (!job || job.businessId !== user.id) notFound();
  const list = await applicantsOf(job.id);
  const btn = "rounded-xl px-3 py-1.5 text-sm font-semibold";
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <Link href={`/jobs/${job.id}`} className="text-sm font-semibold text-violet-600 hover:underline">← {job.title}</Link>
        <h1 className="mt-2 text-3xl font-extrabold">👥 מועמדים ({list.length})</h1>
        <div className="mt-6 grid gap-4">
          {list.map((a) => (
            <article key={a.applicationId} className="rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold">{a.name}{a.age ? `, ${a.age}` : ""}</h2>
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">{bizLabel[a.status]}</span>
              </div>
              <p className="mt-1 text-sm text-slate-500">{[a.city, a.neighborhood, a.school, a.grade].filter(Boolean).join(" · ")}</p>
              {a.message && <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-slate-700">{a.message}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href={`/chat/${a.userId}`} className={`${btn} bg-violet-600 text-white`}>💬 צ׳אט / שיחת וידאו</Link>
                {([["invited", "הזמנה לראיון", "bg-sky-100 text-sky-800"], ["hired", "קבלה לעבודה", "bg-emerald-100 text-emerald-800"], ["rejected", "דחייה", "bg-rose-100 text-rose-800"]] as const).map(([s, label, cls]) => (
                  <form key={s} action={setApplicationStatus}>
                    <input type="hidden" name="applicationId" value={a.applicationId} />
                    <input type="hidden" name="status" value={s} />
                    <button disabled={a.status === s} className={`${btn} ${cls} disabled:opacity-40`}>{label}</button>
                  </form>
                ))}
              </div>
            </article>
          ))}
          {list.length === 0 && <p className="rounded-3xl bg-white/70 p-8 text-center text-slate-500">עדיין לא הגיעו מועמדים.</p>}
        </div>
      </main>
    </>
  );
}
