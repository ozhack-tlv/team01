import Link from "next/link";
import { Suspense } from "react";
import { btnPrimary, inputClass, Shell } from "@/components/nearme";
import { AppHeader, ProviderCard, providerText } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { matchFor } from "@/lib/match";
import { getAnswers, listProviders } from "@/lib/providers";
import { categories, categoryById, days, list, str } from "@/lib/survey";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <SearchContent searchParams={props.searchParams} />
      </Suspense>
    </Shell>
  );
}

async function SearchContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = first(sp.q).trim().toLowerCase().slice(0, 100);
  const category = first(sp.category);
  const city = first(sp.city).trim().toLowerCase().slice(0, 60);
  const mode = first(sp.mode);
  const day = first(sp.day);
  const maxPrice = Number(first(sp.maxPrice));
  const sort = first(sp.sort);
  const minRating = Number(first(sp.minRating)) || 0;

  const all = await listProviders();
  const mine = user.role === "customer" ? await getAnswers(user.id) : {};
  const matches = new Map(all.map((p) => [p.id, matchFor(mine, p.a, p.trust, p.avgRating, p.reviewCount)]));
  const hasMatches = [...matches.values()].some(Boolean);
  const results = all
    .filter((p) => !q || q.split(/\s+/).every((w) => providerText(p).includes(w)))
    .filter((p) => !category || str(p.a, "profession") === category)
    .filter((p) => !city || `${str(p.a, "city")} ${str(p.a, "neighborhood")} ${str(p.a, "workArea")}`.toLowerCase().includes(city))
    .filter((p) => !mode || str(p.a, "mode") === mode || str(p.a, "mode") === "שניהם")
    .filter((p) => !day || list(p.a, "days").includes(day))
    .filter((p) => !maxPrice || Number(str(p.a, "price")) <= maxPrice)
    .filter((p) => !minRating || p.avgRating >= minRating);
  // Customers see the best matches first unless they pick another order.
  if (sort === "match" || (sort === "" && hasMatches)) {
    results.sort((a, b) => (matches.get(b.id)?.percent ?? 0) - (matches.get(a.id)?.percent ?? 0));
  }
  if (sort === "price") results.sort((a, b) => Number(str(a.a, "price")) - Number(str(b.a, "price")));
  if (sort === "rating") results.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
  if (sort === "trust") results.sort((a, b) => b.trust.score - a.trust.score);

  const cat = categoryById(category);
  const filtered = Boolean(q || category || city || mode || day || maxPrice || minRating);

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{cat ? `${cat.emoji} ${cat.label}` : "חיפוש נותני שירות"}</h1>

        <form className="mt-6 grid gap-3 rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5 sm:grid-cols-2 lg:grid-cols-4">
          <input name="q" defaultValue={first(sp.q)} placeholder="מה מחפשים?" className={`${inputClass} sm:col-span-2 lg:col-span-4`} />
          <select name="category" defaultValue={category} className={inputClass}>
            <option value="">כל הקטגוריות</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
            ))}
          </select>
          <input name="city" defaultValue={first(sp.city)} placeholder="עיר או שכונה" className={inputClass} />
          <input name="maxPrice" type="number" min={0} defaultValue={maxPrice || ""} placeholder="מחיר מקסימלי לשעה (₪)" className={inputClass} />
          <select name="mode" defaultValue={mode} className={inputClass}>
            <option value="">אונליין או פיזי</option>
            <option value="אונליין">אונליין</option>
            <option value="פיזי">פיזי</option>
          </select>
          <select name="day" defaultValue={day} className={inputClass}>
            <option value="">כל יום</option>
            {days.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select name="minRating" defaultValue={minRating ? String(minRating) : ""} className={inputClass}>
            <option value="">כל הדירוגים</option>
            <option value="4.5">★ 4.5 ומעלה</option>
            <option value="4">★ 4 ומעלה</option>
            <option value="3">★ 3 ומעלה</option>
          </select>
          <select name="sort" defaultValue={sort} className={inputClass}>
            <option value="">{hasMatches ? "התאמה אליי" : "הכי חדשים"}</option>
            {hasMatches && <option value="new">הכי חדשים</option>}
            <option value="rating">דירוג גבוה</option>
            <option value="trust">ציון אמון גבוה</option>
            <option value="price">מחיר: מהזול ליקר</option>
          </select>
          <div className="flex gap-3 sm:col-span-2 lg:col-span-1">
            <button className={`${btnPrimary} flex-1 py-3.5`}>חיפוש</button>
            {filtered && (
              <Link href="/search" className="inline-flex items-center rounded-2xl px-4 font-semibold text-slate-500 hover:text-slate-800">
                ניקוי
              </Link>
            )}
          </div>
        </form>

        <p className="mt-6 text-slate-500">
          {results.length === 0 ? "לא נמצאו תוצאות" : results.length === 1 ? "נמצא נותן שירות אחד" : `נמצאו ${results.length} נותני שירות`}
        </p>

        {results.length === 0 ? (
          <div className="mt-4 rounded-3xl bg-white/70 p-10 text-center">
            <div className="text-5xl">🔍</div>
            <p className="mt-4 text-lg font-semibold">{filtered ? "אין התאמה לסינון הזה" : "עדיין אין נותני שירות"}</p>
            <p className="mt-1 text-slate-500">
              {filtered ? "נסו להסיר סינון או לחפש משהו אחר." : "הירשמו כנותן שירות כדי להיות הראשונים."}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p) => (
              <ProviderCard key={p.id} p={p} match={matches.get(p.id)} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
