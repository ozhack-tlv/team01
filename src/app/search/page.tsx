import Link from "next/link";
import { Suspense } from "react";
import { btnGhost, btnPrimary, inputClass, Shell } from "@/components/nearme";
import { AppHeader, ProviderCard, providerText } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { distanceKm } from "@/lib/geo";
import { matchFor } from "@/lib/match";
import { getAnswers, listProviders } from "@/lib/providers";
import { categories, categoryById, days, list, str, teachingStyles } from "@/lib/survey";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const PAGE = 12; // cards added by every click on "show more"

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
  const gender = first(sp.gender);
  const maxKm = Number(first(sp.maxKm)) || 0;
  const minMatch = Number(first(sp.minMatch)) || 0;
  const style = first(sp.style);
  const verifiedOnly = first(sp.verified) === "1";
  const onlyMine = first(sp.me) === "1";

  const all = await listProviders();
  const mine = user.role === "customer" ? await getAnswers(user.id) : {};
  const myCity = str(mine, "city");
  const myHood = str(mine, "neighborhood");
  const matches = new Map(all.map((p) => [p.id, matchFor(mine, p.a, p.trust, p.avgRating, p.reviewCount, p.gender)]));
  const km = new Map(all.map((p) => [p.id, myCity ? distanceKm(myCity, myHood, str(p.a, "city"), str(p.a, "neighborhood")) : null]));
  const hasMatches = [...matches.values()].some(Boolean);

  const results = all
    .filter((p) => !onlyMine || matches.get(p.id))
    .filter((p) => !q || q.split(/\s+/).every((w) => providerText(p).includes(w)))
    .filter((p) => !category || str(p.a, "profession") === category)
    .filter((p) => !city || `${str(p.a, "city")} ${str(p.a, "neighborhood")} ${str(p.a, "workArea")}`.toLowerCase().includes(city))
    .filter((p) => !mode || str(p.a, "mode") === mode || str(p.a, "mode") === "שניהם")
    .filter((p) => !day || list(p.a, "days").includes(day))
    .filter((p) => !maxPrice || Number(str(p.a, "price")) <= maxPrice)
    .filter((p) => !minRating || p.avgRating >= minRating)
    .filter((p) => !gender || p.gender === gender)
    .filter((p) => !maxKm || (km.get(p.id) ?? Infinity) <= maxKm)
    .filter((p) => !minMatch || (matches.get(p.id)?.percent ?? 0) >= minMatch)
    .filter((p) => !style || list(p.a, "teachers.style").includes(style))
    .filter((p) => !verifiedOnly || p.verified);

  // Customers see the best matches first unless they pick another order.
  if (sort === "match" || (sort === "" && hasMatches)) {
    results.sort((a, b) => (matches.get(b.id)?.percent ?? 0) - (matches.get(a.id)?.percent ?? 0));
  }
  if (sort === "price") results.sort((a, b) => Number(str(a.a, "price")) - Number(str(b.a, "price")));
  if (sort === "rating") results.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
  if (sort === "trust") results.sort((a, b) => b.trust.score - a.trust.score);
  if (sort === "distance") results.sort((a, b) => (km.get(a.id) ?? 999) - (km.get(b.id) ?? 999));

  // Show the first cards only; "show more" is a link to the same search with a bigger n.
  const shown = Math.min(300, Math.max(PAGE, Math.floor(Number(first(sp.n))) || PAGE));
  const more = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (first(v) && k !== "n") more.set(k, first(v));
  more.set("n", String(shown + PAGE));

  const cat = categoryById(category);
  const activeCount = [category, city, mode, day, maxPrice, minRating, gender, maxKm, minMatch, style, verifiedOnly, sort].filter(Boolean).length;
  const advanced = Boolean(gender || maxKm || minMatch || style || verifiedOnly);
  const filtered = Boolean(q || category || city || mode || day || maxPrice || minRating || advanced);
  const mineChosen = hasMatches;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">
          {cat ? `${cat.emoji} ${cat.label}` : onlyMine ? "המתאימים לכם ✨" : "חיפוש נותני שירות"}
        </h1>
        {mineChosen && !onlyMine && !category && (
          <Link href="/search?me=1" className="mt-2 inline-block text-sm font-semibold text-violet-600 hover:underline">הצג רק את התחומים שבחרתי ←</Link>
        )}
        {onlyMine && (
          <Link href="/search" className="mt-2 inline-block text-sm font-semibold text-violet-600 hover:underline">הצג את כל התחומים ←</Link>
        )}

        <form className="mt-5 flex flex-col gap-3">
          {onlyMine && <input type="hidden" name="me" value="1" />}
          <div className="flex gap-3">
            <input name="q" aria-label="חיפוש חופשי" defaultValue={first(sp.q)} placeholder="מה מחפשים?" className={`${inputClass} flex-1`} />
            <button className={`${btnPrimary} px-6 py-3.5`}>חיפוש</button>
          </div>
          <details className="rounded-2xl border border-white bg-white/70 p-4 shadow-sm">
            <summary className="cursor-pointer select-none font-semibold text-violet-700">🎛️ סינון{activeCount > 0 ? ` (${activeCount} פעילים)` : ""}</summary>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select name="category" aria-label="קטגוריה" defaultValue={category} className={inputClass}>
              <option value="">כל הקטגוריות</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
              ))}
            </select>
            <input name="city" aria-label="עיר או שכונה" defaultValue={first(sp.city)} placeholder="עיר או שכונה" className={inputClass} />
            <input name="maxPrice" aria-label="מחיר מקסימלי לשעה" type="number" min={0} defaultValue={maxPrice || ""} placeholder="מחיר מקסימלי לשעה (₪)" className={inputClass} />
            <select name="mode" aria-label="אונליין או פיזי" defaultValue={mode} className={inputClass}>
              <option value="">אונליין או פיזי</option>
              <option value="אונליין">אונליין</option>
              <option value="פיזי">פיזי</option>
            </select>
            <select name="day" aria-label="יום" defaultValue={day} className={inputClass}>
              <option value="">כל יום</option>
              {days.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select name="minRating" aria-label="דירוג מינימלי" defaultValue={minRating ? String(minRating) : ""} className={inputClass}>
              <option value="">כל הדירוגים</option>
              <option value="4.5">★ 4.5 ומעלה</option>
              <option value="4">★ 4 ומעלה</option>
              <option value="3">★ 3 ומעלה</option>
            </select>
            <select name="sort" aria-label="מיון" defaultValue={sort} className={inputClass}>
              <option value="">{hasMatches ? "מיון: התאמה אליי" : "מיון: הכי חדשים"}</option>
              {hasMatches && <option value="new">הכי חדשים</option>}
              {myCity && <option value="distance">הכי קרוב אליי</option>}
              <option value="rating">דירוג גבוה</option>
              <option value="trust">ציון אמון גבוה</option>
              <option value="price">מחיר: מהזול ליקר</option>
            </select>

              <select name="gender" aria-label="מגדר נותן השירות" defaultValue={gender} className={inputClass}>
                <option value="">מגדר נותן השירות</option>
                <option value="male">גבר</option>
                <option value="female">אישה</option>
              </select>
              {myCity && (
                <select name="maxKm" aria-label="מרחק" defaultValue={maxKm ? String(maxKm) : ""} className={inputClass}>
                  <option value="">כל מרחק</option>
                  <option value="1">באותה שכונה</option>
                  <option value="5">עד 5 ק״מ</option>
                  <option value="10">עד 10 ק״מ</option>
                  <option value="25">עד 25 ק״מ</option>
                  <option value="50">עד 50 ק״מ</option>
                </select>
              )}
              {hasMatches && (
                <select name="minMatch" aria-label="אחוז התאמה מינימלי" defaultValue={minMatch ? String(minMatch) : ""} className={inputClass}>
                  <option value="">כל אחוזי ההתאמה</option>
                  <option value="60">התאמה 60% ומעלה</option>
                  <option value="70">התאמה 70% ומעלה</option>
                  <option value="80">התאמה 80% ומעלה</option>
                  <option value="90">התאמה 90% ומעלה</option>
                </select>
              )}
              <select name="style" aria-label="סגנון הוראה" defaultValue={style} className={inputClass}>
                <option value="">סגנון הוראה</option>
                {teachingStyles.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5">
                <input type="checkbox" name="verified" value="1" defaultChecked={verifiedOnly} className="h-5 w-5 accent-violet-600" />
                <span>מאומתים בלבד ✔</span>
              </label>
              <button className={`${btnPrimary} py-3.5`}>החלת הסינון</button>
            </div>
          </details>

          {filtered && (
            <Link href={onlyMine ? "/search?me=1" : "/search"} className="w-fit text-sm font-semibold text-slate-500 hover:text-slate-800">ניקוי כל הסינונים</Link>
          )}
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
          <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, shown).map((p) => (
              <ProviderCard key={p.id} p={p} match={matches.get(p.id)} km={km.get(p.id)} />
            ))}
          </div>
          {results.length > shown && (
            <div className="mt-8 text-center">
              <p className="text-sm text-slate-500">מוצגים {shown} מתוך {results.length}</p>
              <Link href={`/search?${more}`} scroll={false} replace prefetch={false} className={`${btnGhost} mt-3 w-full sm:w-auto`}>הצג עוד {Math.min(PAGE, results.length - shown)}</Link>
            </div>
          )}
          </>
        )}
      </main>
    </>
  );
}
