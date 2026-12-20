import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/app/chat/AutoRefresh";
import { Shell } from "@/components/nearme";
import { AppHeader, ProviderCard } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { distanceKm } from "@/lib/geo";
import { sql } from "@/lib/db";
import { getSos, letDemoProvidersRespond, responders } from "@/lib/sos";
import { categoryById, str } from "@/lib/survey";
import { closeSos, respondSos } from "../actions";

export default function SosRequestPage(props: PageProps<"/sos/[id]">) {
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
  const s = await getSos(Number(id));
  if (!s) notFound();
  const owner = s.customerId === user.id;
  if (!owner && user.role !== "provider") notFound();
  if (owner) await letDemoProvidersRespond(s);
  const list = owner ? await responders(s.id) : [];
  const live = s.status === "open" && !s.expired;
  const cat = categoryById(s.category);
  const answered = !owner && (await sql`select 1 from sos_responses where request_id = ${s.id} and provider_id = ${user.id}`).length > 0;

  return (
    <>
      <AppHeader user={user} />
      {owner && live && <AutoRefresh />}
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <Link href="/sos" className="text-sm font-semibold text-violet-600 hover:underline">← חזרה</Link>
        <div className="mt-3 rounded-3xl border border-rose-100 bg-white/85 p-6 shadow-xl shadow-rose-500/10">
          <div className="flex items-center gap-4">
            <span className={`grid h-14 w-14 place-items-center rounded-full bg-rose-100 text-3xl ${live ? "animate-pulse" : ""}`}>🚨</span>
            <div>
              <h1 className="text-2xl font-extrabold">{owner ? "הבקשה שלכם" : `${s.customerName} צריך/ה עזרה`}: {cat?.emoji} {cat?.label}</h1>
              <p className="text-sm text-slate-500">{[s.city, s.neighborhood].filter(Boolean).join(", ")} · {live ? "פתוחה" : "נסגרה"}</p>
            </div>
          </div>
          {s.details && <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-slate-700">{s.details}</p>}

          {owner ? (
            <>
              <p className="mt-5 font-bold text-rose-700" aria-live="polite">
                {list.length > 0 ? `${list.length} נותני שירות פנויים ענו!` : live ? "מחפשים מישהו פנוי באזור שלכם..." : "לא נמצא מישהו."}
              </p>
              {live && (
                <form action={closeSos} className="mt-3">
                  <input type="hidden" name="id" value={s.id} />
                  <button className="text-sm font-semibold text-slate-500 hover:underline">סגירת הבקשה (מצאתי)</button>
                </form>
              )}
            </>
          ) : live && user.role === "provider" ? (
            answered ? (
              <p className="mt-5 rounded-2xl bg-emerald-50 p-4 font-semibold text-emerald-700">✅ ענית לבקשה. {s.customerName} קיבל/ה הודעה, ואפשר להמשיך בצ׳אט.</p>
            ) : (
              <form action={respondSos} className="mt-5">
                <input type="hidden" name="id" value={s.id} />
                <button className="rounded-2xl bg-emerald-600 px-6 py-3 font-bold text-white">✋ אני פנוי/ה לעזור</button>
              </form>
            )
          ) : null}
        </div>
        {!owner && answered && <Link href={`/chat/${s.customerId}`} className="mt-4 inline-block font-semibold text-violet-600 hover:underline">💬 לצ׳אט עם {s.customerName}</Link>}
        {owner && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {list.map(({ p }) => (
              <div key={p.id} className="flex flex-col gap-2">
                <ProviderCard p={p} km={distanceKm(s.city, s.neighborhood, str(p.a, "city"), str(p.a, "neighborhood"))} />
                <Link href={`/chat/${p.id}`} className="rounded-2xl bg-violet-600 px-4 py-2.5 text-center font-semibold text-white">💬 לדבר עכשיו</Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
