import Link from "next/link";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader, ProviderCard } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { favoriteIds } from "@/lib/favorites";
import { listProviders } from "@/lib/providers";

export default function FavoritesPage() {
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
  const ids = user.role === "customer" ? await favoriteIds(user.id) : [];
  const all = await listProviders();
  const mine = ids.map((id) => all.find((p) => p.id === id)).filter((p) => p !== undefined);
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">❤️ המועדפים שלי</h1>
        {mine.length === 0 ? (
          <div className="mt-6 rounded-3xl bg-white/70 p-10 text-center">
            <div className="text-5xl">🤍</div>
            <p className="mt-4 text-lg font-semibold">עדיין אין מועדפים</p>
            <p className="mt-1 text-slate-500">לחצו על הלב בפרופיל של נותן שירות כדי לשמור אותו כאן.</p>
            <Link href="/search" className="mt-5 inline-block font-semibold text-violet-600 hover:underline">לחיפוש ←</Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((p) => (
              <ProviderCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
