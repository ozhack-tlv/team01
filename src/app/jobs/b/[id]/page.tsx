import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdPlayer } from "@/components/AdPlayer";
import { Shell } from "@/components/nearme";
import { AppHeader, VerifiedBadge } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { getBusiness, jobsOf } from "@/lib/jobs";
import { getVideo } from "@/lib/videos";
import { JobCard } from "../../parts";

export default function BusinessPage(props: PageProps<"/jobs/b/[id]">) {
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
  const biz = await getBusiness(Number(id));
  if (!biz) notFound();
  const jobs = (await jobsOf(biz.id)).filter((j) => j.status === "open");
  const video = await getVideo(biz.id);
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-xl shadow-violet-500/10 sm:p-8">
          <p className="text-4xl">🏪</p>
          <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-extrabold">{biz.name}{biz.verified && <VerifiedBadge />}</h1>
          <p className="mt-1 text-slate-600">{[biz.type, biz.city, biz.neighborhood, biz.address].filter(Boolean).join(" · ")}</p>
          {biz.bio && <p className="mt-4 leading-8 text-slate-700">{biz.bio}</p>}
          {biz.phone && <p className="mt-3 text-sm text-slate-500">📞 {biz.phone}</p>}
          {user.id !== biz.id && (
            <Link href={`/chat/${biz.id}`} className="mt-4 inline-block text-sm font-semibold text-violet-600 hover:underline">💬 שליחת הודעה לעסק</Link>
          )}
        </div>
        {video && (
          <section className="mt-8">
            <h2 className="mb-3 text-xl font-extrabold">🎬 הכירו אותנו</h2>
            <AdPlayer script={video.script} />
            {user.id === biz.id && <p className="mt-3 text-center text-sm"><Link href="/studio" className="font-semibold text-violet-600 hover:underline">עריכת הסרטון</Link></p>}
          </section>
        )}
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">משרות פתוחות ({jobs.length})</h2>
          <div className="mt-3 grid gap-3">
            {jobs.map((j) => <JobCard key={j.id} job={j} />)}
            {jobs.length === 0 && <p className="rounded-3xl bg-white/70 p-6 text-center text-slate-500">אין כרגע משרות פתוחות.</p>}
          </div>
        </section>
      </main>
    </>
  );
}
