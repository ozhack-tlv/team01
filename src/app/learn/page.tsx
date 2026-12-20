import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { categoryById } from "@/lib/survey";
import { TrackForm } from "./forms";

export default function LearnPage() {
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
  if (user.role !== "customer") redirect("/home");
  const tracks = await sql`
    select t.id, t.category, t.goal, t.weeks,
      (select count(*)::int from learning_steps s where s.track_id = t.id) as total,
      (select count(*)::int from learning_steps s where s.track_id = t.id and s.done_at is not null) as done
    from learning_tracks t where t.user_id = ${user.id} order by t.created_at desc`;
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🎯 מסלול למידה</h1>
        <p className="mt-2 text-slate-500">מגדירים מטרה, ואנחנו בונים תוכנית שבוע אחרי שבוע, עם אבני דרך, מעקב התקדמות והמלצה על מי שהכי מתאים ללוות אתכם.</p>
        {tracks.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-extrabold">המסלולים שלי</h2>
            <div className="mt-3 grid gap-3">
              {tracks.map((t) => {
                const pct = Number(t.total) ? Math.round((Number(t.done) / Number(t.total)) * 100) : 0;
                const c = categoryById(String(t.category));
                return (
                  <Link key={String(t.id)} href={`/learn/${t.id}`} className="rounded-3xl border border-white bg-white/80 p-5 shadow hover:shadow-lg">
                    <p className="font-extrabold">{c?.emoji} {String(t.goal)}</p>
                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" style={{ width: `${pct}%` }} /></div>
                    <p className="mt-1 text-xs text-slate-500">{pct}% · {String(t.weeks)} שבועות</p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <section className="mt-8 rounded-3xl bg-white/80 p-6 shadow-lg shadow-violet-500/5">
          <h2 className="mb-4 text-xl font-extrabold">מסלול חדש</h2>
          <TrackForm />
        </section>
      </main>
    </>
  );
}
