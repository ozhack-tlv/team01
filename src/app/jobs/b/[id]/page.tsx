import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdPlayer } from "@/components/AdPlayer";
import { Shell } from "@/components/nearme";
import { AppHeader, VerifiedBadge } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { businessReviews, businessVisible, canReviewBusiness, getBusiness, jobsOf } from "@/lib/jobs";
import { reportUser } from "../../safety";
import { reviewBusiness } from "../../actions";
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
  const mine = user.id === biz.id;
  const visible = await businessVisible(biz.id);
  if (!visible && !mine && !user.isAdmin) notFound();
  const jobs = (await jobsOf(biz.id)).filter((j) => j.status === "open");
  const video = await getVideo(biz.id);
  const reviews = await businessReviews(biz.id);
  const canReview = user.role === "customer" ? await canReviewBusiness(user.id, biz.id) : "no";
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        {mine && !biz.verified && (
          <p className="mb-4 rounded-2xl bg-amber-50 p-4 font-semibold text-amber-900">⏳ העסק שלכם ממתין לאימות של צוות האתר. עד אז הוא והמשרות שלו לא מוצגים לבני נוער. נתקשר למספר שרשמתם.</p>
        )}
        <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-xl shadow-violet-500/10 sm:p-8">
          <p className="text-4xl">🏪</p>
          <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-extrabold">{biz.name}{biz.verified && <VerifiedBadge />}</h1>
          <p className="mt-1 text-slate-600">{[biz.type, biz.city, biz.neighborhood, biz.address].filter(Boolean).join(" · ")}</p>
          {reviews.list.length > 0 && (
            <p className="mt-2 font-bold text-amber-600">★ {reviews.avg.toFixed(1)} <span className="font-normal text-slate-500">({reviews.list.length} ביקורות)</span></p>
          )}
          {biz.bio && <p className="mt-4 leading-8 text-slate-700">{biz.bio}</p>}
          {biz.phone && <p className="mt-3 text-sm text-slate-500">📞 {biz.phone}</p>}
          {user.id !== biz.id && user.role === "customer" && (
            <form action={reportUser} className="mt-3">
              <input type="hidden" name="userId" value={biz.id} />
              <input type="hidden" name="reason" value="דיווח מדף העסק" />
              <button className="text-sm text-slate-500 hover:text-rose-600 hover:underline">🚩 דיווח על העסק</button>
            </form>
          )}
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
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">ביקורות של עובדים ({reviews.list.length})</h2>
          {canReview === "yes" && (
            <form action={reviewBusiness} className="mt-3 flex flex-col gap-3 rounded-3xl bg-violet-50 p-5">
              <input type="hidden" name="businessId" value={biz.id} />
              <p className="font-semibold">עבדתם כאן? ספרו איך היה:</p>
              <label className="flex items-center gap-3">דירוג
                <select name="rating" defaultValue="5" className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2"><input type="checkbox" name="fairPay" defaultChecked /> השכר היה הוגן ובזמן</label>
              <textarea name="comment" rows={3} maxLength={600} placeholder="איך היחס? מה כדאי לדעת?" className="rounded-2xl border border-slate-200 bg-white px-4 py-3" />
              <button className="rounded-2xl bg-violet-600 px-5 py-3 font-semibold text-white">שליחת ביקורת</button>
            </form>
          )}
          {canReview === "done" && <p className="mt-3 text-sm text-slate-500">כבר כתבתם ביקורת, תודה!</p>}
          <div className="mt-3 grid gap-3">
            {reviews.list.map((r) => (
              <article key={r.id} className="rounded-3xl border border-white bg-white/80 p-4">
                <p className="font-bold">{r.name} <span className="text-amber-600">{"★".repeat(r.rating)}</span> <span className={r.fairPay ? "text-xs text-emerald-700" : "text-xs text-rose-700"}>{r.fairPay ? "✔ שכר הוגן" : "✖ בעיה בשכר"}</span></p>
                {r.comment && <p className="mt-1 text-slate-700">{r.comment}</p>}
              </article>
            ))}
            {reviews.list.length === 0 && <p className="rounded-3xl bg-white/70 p-5 text-center text-sm text-slate-500">עדיין אין ביקורות. מי שהתקבל לעבודה כאן יוכל לכתוב אחת.</p>}
          </div>
        </section>
      </main>
    </>
  );
}
