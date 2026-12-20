import Link from "next/link";
import { redirect } from "next/navigation";
import { isBusiness } from "@/lib/jobs";
import { Suspense } from "react";
import { btnPrimary, inputClass, Shell } from "@/components/nearme";
import { AppHeader, ProviderCard } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { categoriesOf, matchFor } from "@/lib/match";
import { getAnswers, listProviders } from "@/lib/providers";
import { AdPlayer } from "@/components/AdPlayer";
import { siteAd } from "@/lib/video";
import { categories, categoryById, str } from "@/lib/survey";

export default function HomePage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <HomeContent />
      </Suspense>
    </Shell>
  );
}

async function HomeContent() {
  const user = await requireUser();
  if (user.role === "provider" && (await isBusiness(user.id))) redirect("/jobs/mine");
  const providers = await listProviders();
  const mine = user.role === "customer" ? await getAnswers(user.id) : {};
  const chosen = categoriesOf(mine).filter((c) => categoryById(c));

  const counts = new Map<string, number>();
  for (const p of providers) {
    const c = str(p.a, "profession");
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }

  // For each category the customer chose: the providers sorted by how well they match.
  const sections = chosen.map((cat) => {
    const matches = providers
      .filter((p) => str(p.a, "profession") === cat)
      .map((p) => ({ p, match: matchFor(mine, p.a, p.trust, p.avgRating, p.reviewCount, p.gender) }))
      .sort((a, b) => (b.match?.percent ?? 0) - (a.match?.percent ?? 0));
    return { cat: categoryById(cat)!, matches };
  });
  const topRated = [...providers]
    .filter((p) => p.reviewCount >= 3)
    .sort((x, y) => y.avgRating - x.avgRating || y.reviewCount - x.reviewCount)
    .slice(0, 3);
  const recent = providers.slice(0, 3);
  const totalMatches = sections.reduce((n, s) => n + s.matches.length, 0);

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-6">
        <section className="animate-fade-up">
          <p className="font-medium text-violet-600">{user.role === "provider" ? "נותן שירות" : "לקוח"}</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">שלום {user.firstName} 👋</h1>
          <p className="mt-3 text-lg text-slate-500">
            {sections.length > 0
              ? totalMatches > 0
                ? `מצאנו ${totalMatches} נותני שירות בתחומים שבחרתם, מסודרים לפי התאמה אליכם.`
                : "עדיין אין נותני שירות בתחומים שבחרתם. אפשר לעיין בקטגוריות האחרות."
              : "מה מחפשים היום?"}
          </p>

          {user.role === "customer" && (
            <Link href="/learn" className="mt-4 me-3 inline-flex items-center gap-2 rounded-2xl bg-violet-100 px-5 py-3 font-bold text-violet-800 hover:bg-violet-200">🎯 מסלול למידה</Link>
          )}
          {user.role === "customer" && (
            <Link href="/sos" className="mt-4 me-3 inline-flex items-center gap-2 rounded-2xl bg-rose-100 px-5 py-3 font-bold text-rose-800 hover:bg-rose-200">🚨 צריך מישהו עכשיו</Link>
          )}
          {user.role === "customer" && (
            <Link href="/jobs" className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-amber-100 px-5 py-3 font-bold text-amber-900 hover:bg-amber-200">💼 מחפשים עבודה? עסקים בסביבה מחפשים עובדים</Link>
          )}
          <form action="/search" className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              name="q"
              aria-label="חיפוש"
              placeholder="חפשו מורה למתמטיקה, מאמן כדורגל, בייביסיטר..."
              className={`${inputClass} flex-1 py-4 text-lg`}
            />
            <button className={btnPrimary}>חיפוש</button>
          </form>
        </section>

        <section className="mt-10 grid items-center gap-8 rounded-[2rem] border border-white bg-white/70 p-6 shadow-xl shadow-violet-500/10 md:grid-cols-2 md:p-10">
          <div>
            <p className="font-semibold text-violet-600">🎬 תראו איך זה עובד</p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">חצי דקה, וזה ברור</h2>
            <p className="mt-3 text-lg text-slate-500">סרטון קצר שמסביר איך מוצאים נותן שירות מושלם, קובעים ומשאירים ביקורת.</p>
          </div>
          <AdPlayer script={siteAd} />
        </section>

        {sections.map(({ cat, matches }) => (
          <section key={cat.id} className="mt-12">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold">
                {cat.emoji} {cat.label} <span className="text-base font-medium text-slate-500">בשבילכם</span>
              </h2>
              {matches.length > 0 && (
                <Link href={`/search?category=${cat.id}`} className="shrink-0 font-semibold text-violet-600 hover:underline">
                  סינון וכל ה-{matches.length} ←
                </Link>
              )}
            </div>
            {matches.length === 0 ? (
              <p className="mt-4 rounded-3xl bg-white/70 p-6 text-slate-500">עדיין אין נותני שירות בתחום הזה.</p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {matches.slice(0, 6).map(({ p, match }) => (
                  <ProviderCard key={p.id} p={p} match={match} />
                ))}
              </div>
            )}
          </section>
        ))}

        <h2 className="mt-14 text-2xl font-bold">{sections.length > 0 ? "כל הקטגוריות" : "קטגוריות"}</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => {
            const n = counts.get(c.id) ?? 0;
            return (
              <Link
                key={c.id}
                href={`/search?category=${c.id}`}
                className="rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/15"
              >
                <div className="text-4xl">{c.emoji}</div>
                <div className="mt-3 font-semibold">{c.label}</div>
                <div className="mt-1 text-sm text-slate-500">{n === 0 ? "עדיין אין" : n === 1 ? "נותן שירות אחד" : `${n} נותני שירות`}</div>
              </Link>
            );
          })}
        </div>

        {providers.length > 0 && (
          <>
            <h2 className="mt-14 text-2xl font-bold">🏆 הכי מדורגים</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topRated.map((p) => (
                <ProviderCard key={p.id} p={p} />
              ))}
            </div>
            <div className="mt-14 flex items-end justify-between">
              <h2 className="text-2xl font-bold">🆕 הצטרפו לאחרונה</h2>
              <Link href="/search" className="font-semibold text-violet-600 hover:underline">לכל נותני השירות ←</Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((p) => (
                <ProviderCard key={p.id} p={p} />
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
