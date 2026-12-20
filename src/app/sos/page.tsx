import Link from "next/link";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { getAnswers } from "@/lib/providers";
import { mySos, openSosFor } from "@/lib/sos";
import { categoryById, str } from "@/lib/survey";
import { SosForm } from "./forms";

export default function SosPage() {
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
  const me = await getAnswers(user.id);
  const mine = user.role === "customer" ? await mySos(user.id) : [];
  const incoming = user.role === "provider" ? await openSosFor(user.id, str(me, "profession"), str(me, "city")) : [];
  const chosen = Array.isArray(me.categories) ? (me.categories as string[]) : [];
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🚨 צריך מישהו עכשיו</h1>
        {user.role === "customer" ? (
          <>
            <p className="mt-2 text-slate-500">שולחים בקשה דחופה, ונותני שירות פנויים באזור שלכם עונים תוך שניות. בוחרים מי שמתאים ומדברים איתו מיד.</p>
            <div className="mt-8"><SosForm defaults={chosen} /></div>
            {mine.length > 0 && (
              <section className="mt-10">
                <h2 className="text-xl font-extrabold">הבקשות האחרונות שלי</h2>
                <div className="mt-3 grid gap-2">
                  {mine.map((s) => (
                    <Link key={s.id} href={`/sos/${s.id}`} className="rounded-2xl bg-white/80 px-4 py-3 font-semibold hover:bg-white">
                      {categoryById(s.category)?.emoji} {categoryById(s.category)?.label} · {s.status === "open" && !s.expired ? "פתוחה" : "נסגרה"}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="mt-6">
            <p className="text-slate-500">בקשות דחופות בתחום ובעיר שלכם:</p>
            <div className="mt-4 grid gap-3">
              {incoming.map((s) => (
                <Link key={s.id} href={`/sos/${s.id}`} className="rounded-3xl border border-rose-100 bg-white/80 p-5 shadow hover:shadow-lg">
                  <p className="font-extrabold">🚨 {s.customerName} צריך/ה עזרה ב{categoryById(s.category)?.label}</p>
                  {s.details && <p className="mt-1 text-slate-600">{s.details}</p>}
                </Link>
              ))}
              {incoming.length === 0 && <p className="rounded-3xl bg-white/70 p-8 text-center text-slate-500">אין כרגע בקשות דחופות. נעדכן אתכם בהתראה.</p>}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
