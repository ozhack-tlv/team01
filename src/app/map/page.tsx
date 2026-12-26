import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { cityCenter, coordsOf } from "@/lib/geo";
import { getAnswers, listProviders } from "@/lib/providers";
import { openJobsByBusiness } from "@/lib/jobs";
import { categoryById, str } from "@/lib/survey";
import { MapView, type Pin } from "./MapView";

export default function MapPage(props: PageProps<"/map">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </Shell>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category : "";
  const all = await listProviders();
  const mine = user.role === "customer" ? await getAnswers(user.id) : {};
  const center = cityCenter(str(mine, "city")) ?? cityCenter("תל אביב")!;

  // Without a category: the customer's own categories, or the 40 most trusted providers (a map with 170 pins is unreadable).
  const wanted = new Set(Array.isArray(mine.categories) ? (mine.categories as string[]) : []);
  const pins: Pin[] = [];
  const pool = category ? all : wanted.size ? all.filter((p) => wanted.has(str(p.a, "profession"))) : [...all].sort((a, b) => b.trust.score - a.trust.score).slice(0, 40);
  for (const p of pool) {
    const cat = categoryById(str(p.a, "profession"));
    if (!cat || (category && cat.id !== category)) continue;
    const pos = coordsOf(str(p.a, "city"), p.id);
    if (!pos) continue;
    pins.push({ id: p.id, name: `${p.firstName} ${p.lastName}`, lat: pos[0], lng: pos[1], price: Number(str(p.a, "price")) || 0, rating: p.avgRating, reviews: p.reviewCount, emoji: cat.emoji, label: cat.label });
  }
  // Customers also see businesses that are hiring (only jobs that fit their age), as amber pins.
  const show = typeof sp.show === "string" ? sp.show : "all";
  if (user.role === "customer" && show !== "providers") {
    if (show === "jobs") pins.length = 0;
    const age = Number(str(mine, "age")) || 0;
    for (const j of await openJobsByBusiness(age)) {
      const pos = coordsOf(j.business.city, j.business.id);
      if (!pos) continue;
      pins.push({ id: j.business.id, name: j.business.name, lat: pos[0], lng: pos[1], price: 0, rating: 0, reviews: 0, emoji: "💼", label: `דרושים: ${j.count} משרות`, href: `/jobs/b/${j.business.id}`, tag: `עד ₪${j.maxPay}/שעה` });
    }
  }
  const cats = [...new Set(all.map((p) => str(p.a, "profession")))].map(categoryById).filter(Boolean);

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🗺️ מי קרוב אליכם</h1>
        <p className="mt-2 text-slate-500">לחצו על כרטיס כדי לראות את הפרופיל. אפשר לגרור ולסובב את המפה (Ctrl + גרירה לשינוי זווית).</p>
        <form className="mt-4 flex flex-wrap gap-3">
          <select name="category" aria-label="קטגוריה" defaultValue={category} className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <option value="">כל הקטגוריות</option>
            {cats.map((c) => (
              <option key={c!.id} value={c!.id}>{c!.emoji} {c!.label}</option>
            ))}
          </select>
          {user.role === "customer" && (
            <select name="show" defaultValue={show} aria-label="מה להציג" className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <option value="all">נותני שירות ועבודות</option>
              <option value="providers">רק נותני שירות</option>
              <option value="jobs">רק עבודות 💼</option>
            </select>
          )}
          <button className="rounded-2xl bg-violet-600 px-5 py-3 font-semibold text-white">הצג</button>
          <span className="self-center text-slate-500">{pins.length} על המפה</span>
        </form>
        <div className="mt-4">
          <MapView pins={pins} center={center} />
        </div>
        {pins.length > 0 && (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="רשימת נותני השירות במפה">
            {[...pins].sort((a, b) => b.rating - a.rating).map((p) => (
              <li key={p.id}>
                <a href={p.href ?? `/provider/${p.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-white bg-white/80 p-4 shadow hover:shadow-lg">
                  <span className="font-semibold">{p.emoji} {p.name}</span>
                  <span className="text-slate-600">{p.tag ? `${p.label} · ${p.tag}` : `${p.price ? `₪${p.price}` : "חינם"} · ${p.reviews ? `★ ${p.rating.toFixed(1)}` : "חדש"}`}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
