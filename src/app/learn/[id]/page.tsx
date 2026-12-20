import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader, ProviderCard } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import { matchFor } from "@/lib/match";
import { getAnswers, listProviders } from "@/lib/providers";
import { categoryById, str } from "@/lib/survey";
import { deleteTrack, toggleStep } from "../actions";

export default function TrackPage(props: PageProps<"/learn/[id]">) {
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
  if (user.role !== "customer") redirect("/home");
  const { id } = await params;
  const trackId = Number(id);
  if (!Number.isSafeInteger(trackId)) notFound();
  const t = (await sql`select *, floor(extract(epoch from (now() - created_at)) / 604800)::int as weeks_in from learning_tracks where id = ${trackId} and user_id = ${user.id}`)[0];
  if (!t) notFound();
  const steps = await sql`select id, week, title, done_at from learning_steps where track_id = ${trackId} order by position`;
  const category = String(t.category);
  const cat = categoryById(category);
  const weeks = Number(t.weeks);
  const perWeek = Number(t.lessons_per_week);
  const doneCount = steps.filter((s) => s.done_at).length;
  const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
  const currentWeek = Math.min(weeks, Number(t.weeks_in) + 1);

  // Real lessons taken in this field since the track started.
  const lessons = await sql`
    select b.booking_date::text as d from bookings b join profiles p on p.user_id = b.provider_id
    where b.customer_id = ${user.id} and b.status = 'completed' and p.answers->>'profession' = ${category} and b.updated_at >= ${t.created_at as string}`;
  const weekStart = new Date(t.created_at as string).getTime() + (currentWeek - 1) * 7 * 86400_000;
  const thisWeek = (await sql`
    select count(*)::int as n from bookings b join profiles p on p.user_id = b.provider_id
    where b.customer_id = ${user.id} and b.status = 'completed' and p.answers->>'profession' = ${category} and b.updated_at >= ${new Date(weekStart).toISOString()}`)[0].n as number;

  const me = await getAnswers(user.id);
  const best = (await listProviders())
    .filter((p) => str(p.a, "profession") === category)
    .map((p) => ({ p, m: matchFor(me, p.a, p.trust, p.avgRating, p.reviewCount, p.gender) }))
    .sort((a, b) => (b.m?.percent ?? 0) - (a.m?.percent ?? 0))[0];

  const byWeek = new Map<number, typeof steps>();
  for (const s of steps) byWeek.set(Number(s.week), [...(byWeek.get(Number(s.week)) ?? []), s]);

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <Link href="/learn" className="text-sm font-semibold text-violet-600 hover:underline">← כל המסלולים</Link>
        <div className="mt-3 rounded-3xl border border-white bg-white/85 p-6 shadow-xl shadow-violet-500/10">
          <p className="text-4xl">{cat?.emoji ?? "🎯"}</p>
          <h1 className="mt-2 text-3xl font-extrabold">{String(t.goal)}</h1>
          <p className="mt-1 text-slate-500">{cat?.label} · {weeks} שבועות · {perWeek} שיעורים בשבוע</p>
          <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all" style={{ width: `${pct}%` }} /></div>
          <p className="mt-2 font-bold">{pct}% הושלם ({doneCount} מתוך {steps.length} אבני דרך)</p>
          {pct === 100 && <p className="mt-3 rounded-2xl bg-emerald-50 p-4 text-lg font-extrabold text-emerald-700">🏆 הגעתם ליעד! כל הכבוד!</p>}
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 px-4 py-3"><p className="text-xs text-slate-500">שיעורים שהושלמו במסלול</p><p className="text-xl font-extrabold">{lessons.length}</p></div>
            <div className="rounded-2xl bg-slate-50 px-4 py-3"><p className="text-xs text-slate-500">השבוע (יעד {perWeek})</p><p className="text-xl font-extrabold">{thisWeek}/{perWeek} {thisWeek >= perWeek ? "✅" : ""}</p></div>
          </div>
        </div>

        {best && (
          <section className="mt-8">
            <h2 className="text-xl font-extrabold">מי הכי מתאים ללוות אתכם</h2>
            <div className="mt-3 max-w-md">
              <ProviderCard p={best.p} match={best.m} km={distanceKm(str(me, "city"), str(me, "neighborhood"), str(best.p.a, "city"), str(best.p.a, "neighborhood"))} />
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="text-xl font-extrabold">התוכנית שלכם</h2>
          <div className="mt-3 grid gap-4">
            {[...byWeek.entries()].map(([w, list]) => (
              <div key={w} className={`rounded-3xl border p-5 ${w === currentWeek ? "border-violet-300 bg-violet-50/70" : "border-white bg-white/80"}`}>
                <h3 className="font-extrabold">שבוע {w} {w === currentWeek && <span className="ms-2 rounded-full bg-violet-600 px-2.5 py-0.5 text-xs text-white">עכשיו</span>}</h3>
                <ul className="mt-3 grid gap-2">
                  {list.map((s) => (
                    <li key={String(s.id)}>
                      <form action={toggleStep}>
                        <input type="hidden" name="stepId" value={String(s.id)} />
                        <button className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-start hover:bg-white" aria-pressed={Boolean(s.done_at)}>
                          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${s.done_at ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"}`}>{s.done_at ? "✓" : ""}</span>
                          <span className={s.done_at ? "text-slate-400 line-through" : ""}>{String(s.title)}</span>
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <form action={deleteTrack} className="mt-10">
          <input type="hidden" name="id" value={trackId} />
          <button className="text-sm font-semibold text-rose-600 hover:underline">מחיקת המסלול</button>
        </form>
      </main>
    </>
  );
}
