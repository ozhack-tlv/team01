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
import { categories, categoryById, str, type Category } from "@/lib/survey";

export default function HomePage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <HomeContent />
      </Suspense>
    </Shell>
  );
}

const quick = [
  { href: "/sos", icon: "🚨", label: "צריך עכשיו", color: "bg-rose-100 text-rose-800" },
  { href: "/jobs", icon: "💼", label: "עבודות", color: "bg-amber-100 text-amber-900" },
  { href: "/learn", icon: "🎯", label: "מסלול למידה", color: "bg-violet-100 text-violet-800" },
];

// Cards side by side: swiped sideways on a phone, a regular grid on wider screens.
function CardRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="-mx-6 mt-3 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pb-4 pt-1 *:w-[80%] *:shrink-0 *:snap-start sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:*:w-auto lg:grid-cols-3">
      {children}
    </div>
  );
}

function CategoryTile({ c, n }: { c: Category; n: number }) {
  return (
    <Link href={`/search?category=${c.id}`} className="flex items-center gap-3 rounded-2xl border border-white bg-white/80 p-3 shadow-md shadow-violet-500/5 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-4">
      <span aria-hidden className="text-2xl sm:text-3xl">{c.emoji}</span>
      <span className="min-w-0">
        <span className="block font-semibold leading-tight">{c.label}</span>
        <span className="text-sm text-slate-500">{n === 0 ? "עדיין אין" : n === 1 ? "אחד" : `${n} באתר`}</span>
      </span>
    </Link>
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
  // Fields that already have providers come first.
  const sorted = categories.filter((c) => !chosen.includes(c.id)).sort((x, y) => (counts.get(y.id) ?? 0) - (counts.get(x.id) ?? 0));
  const totalMatches = sections.reduce((n, s) => n + s.matches.length, 0);

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-6">
        <section className="animate-fade-up">
          <p className="font-medium text-violet-600">{user.role === "provider" ? "נותן שירות" : "לקוח"}</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">שלום {user.firstName} 👋</h1>
          <p className="mt-2 text-slate-500 sm:text-lg">
            {sections.length > 0
              ? totalMatches > 0
                ? `מצאנו ${totalMatches} נותני שירות בתחומים שבחרתם, מסודרים לפי התאמה אליכם.`
                : "עדיין אין נותני שירות בתחומים שבחרתם. אפשר לעיין בקטגוריות האחרות."
              : "מה מחפשים היום?"}
          </p>

          <form action="/search" className="mt-5 flex gap-2 sm:gap-3">
            <input
              name="q"
              aria-label="חיפוש"
              placeholder="מורה למתמטיקה, בייביסיטר..."
              className={`${inputClass} min-w-0 flex-1 sm:py-4 sm:text-lg`}
            />
            <button className={`${btnPrimary} !px-5 !py-3.5 sm:!px-8`}>חיפוש</button>
          </form>

          {user.role === "customer" && (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
              {quick.map((x) => (
                <Link key={x.href} href={x.href} className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-3.5 text-center font-bold leading-tight transition hover:-translate-y-0.5 sm:flex-row sm:justify-center sm:gap-3 sm:text-lg ${x.color}`}>
                  <span aria-hidden className="text-2xl">{x.icon}</span>
                  {x.label}
                </Link>
              ))}
            </div>
          )}
        </section>

        {sections.map(({ cat, matches }) => (
          <section key={cat.id} className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold">
                {cat.emoji} {cat.label} <span className="text-base font-medium text-slate-500">בשבילכם</span>
              </h2>
              {matches.length > 0 && (
                <Link href={`/search?category=${cat.id}`} className="shrink-0 py-1 font-semibold text-violet-600 hover:underline">
                  כל ה-{matches.length} ←
                </Link>
              )}
            </div>
            {matches.length === 0 ? (
              <p className="mt-4 rounded-3xl bg-white/70 p-6 text-slate-500">עדיין אין נותני שירות בתחום הזה.</p>
            ) : (
              <CardRow label={cat.label}>
                {matches.slice(0, 6).map(({ p, match }) => (
                  <ProviderCard key={p.id} p={p} match={match} />
                ))}
              </CardRow>
            )}
          </section>
        ))}

        <h2 className="mt-12 text-2xl font-bold">{sections.length > 0 ? "עוד תחומים" : "קטגוריות"}</h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {sorted.slice(0, 8).map((c) => <CategoryTile key={c.id} c={c} n={counts.get(c.id) ?? 0} />)}
        </div>
        <details className="group mt-3">
          <summary className="cursor-pointer list-none rounded-2xl border border-slate-200 bg-white/80 py-3 text-center font-semibold text-violet-700 group-open:hidden">עוד {sorted.length - 8} תחומים</summary>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {sorted.slice(8).map((c) => <CategoryTile key={c.id} c={c} n={counts.get(c.id) ?? 0} />)}
          </div>
        </details>

        {providers.length > 0 && (
          <>
            <h2 className="mt-12 text-2xl font-bold">🏆 הכי מדורגים</h2>
            <CardRow label="הכי מדורגים">
              {topRated.map((p) => (
                <ProviderCard key={p.id} p={p} />
              ))}
            </CardRow>
            <div className="mt-10 flex items-end justify-between">
              <h2 className="text-2xl font-bold">🆕 הצטרפו לאחרונה</h2>
              <Link href="/search" className="py-1 font-semibold text-violet-600 hover:underline">לכולם ←</Link>
            </div>
            <CardRow label="הצטרפו לאחרונה">
              {recent.map((p) => (
                <ProviderCard key={p.id} p={p} />
              ))}
            </CardRow>
          </>
        )}

        <section className="mt-12 grid items-center gap-6 rounded-[2rem] border border-white bg-white/70 p-5 shadow-xl shadow-violet-500/10 md:grid-cols-2 md:p-10">
          <div>
            <p className="font-semibold text-violet-600">🎬 תראו איך זה עובד</p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-4xl">כל האתר בסרטון קצר</h2>
            <p className="mt-3 text-slate-500 sm:text-lg">איך מוצאים נותן שירות מתאים, קובעים ומשאירים ביקורת.</p>
          </div>
          <AdPlayer script={siteAd} />
        </section>
      </main>
    </>
  );
}
