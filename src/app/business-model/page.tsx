import Link from "next/link";
import { btnPrimary, NearMeLogo, Shell } from "@/components/nearme";
import { Calculator } from "./Calculator";

export const metadata = { title: "איך אנחנו מרוויחים | NearMe+" };

// The plan of the team. Change the numbers here.
const FEE = 0.1;
const BUSINESS_MONTHLY = 49;

const sources = [
  { icon: "🤝", title: "עמלה על שיעור", price: `${FEE * 100}%`, who: "משלם נותן השירות", text: "רק כשהשיעור התקיים ושולם. לא היה שיעור, אין עמלה." },
  { icon: "🏪", title: "מנוי לעסקים", price: `₪${BUSINESS_MONTHLY} לחודש`, who: "משלם העסק", text: "המשרה הראשונה בחינם. מי שמגייס באופן קבוע משלם מנוי ומפרסם כמה משרות שצריך." },
  { icon: "📣", title: "מקום מקודם", price: "לפי שבוע", who: "משלם נותן השירות או העסק", text: "מופיעים גבוה יותר בחיפוש, תמיד עם הסימון ״מקודם״. זה לא משנה את אחוז ההתאמה." },
];

const never = ["תשלום מבני נוער כדי להגיש מועמדות", "מכירת מידע של משתמשים", "ציון אמון או ביקורות תמורת כסף"];

export default function BusinessModelPage() {
  return (
    <Shell>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <NearMeLogo />
        <Link href="/" className="rounded-xl px-4 py-2.5 font-semibold text-slate-700 hover:bg-white/70">לדף הראשי</Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-balance text-4xl font-extrabold sm:text-5xl">איך אנחנו מרוויחים</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">
          למי שמחפש שירות או עבודה, האתר בחינם. אנחנו מרוויחים רק כשנותני שירות ועסקים מרוויחים.
        </p>
        <p className="mt-4 w-fit rounded-2xl bg-amber-100 px-4 py-2.5 font-semibold text-amber-900">זו התוכנית שלנו להמשך. היום התשלומים באתר הם הדגמה, ולא נגבית עמלה.</p>

        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {sources.map((s) => (
            <li key={s.title} className="flex flex-col rounded-3xl border border-white bg-white/85 p-6 shadow-lg shadow-violet-500/5">
              <span aria-hidden className="text-4xl">{s.icon}</span>
              <h2 className="mt-3 text-xl font-extrabold">{s.title}</h2>
              <p className="mt-1 text-3xl font-extrabold text-violet-700">{s.price}</p>
              <p className="mt-1 text-sm font-semibold text-slate-500">{s.who}</p>
              <p className="mt-3 leading-7 text-slate-700">{s.text}</p>
            </li>
          ))}
        </ul>

        <h2 className="mb-5 mt-14 text-3xl font-extrabold">כמה זה יוצא?</h2>
        <Calculator fee={FEE} />

        <section className="mt-14 rounded-[2rem] bg-slate-900 p-7 text-white sm:p-10">
          <h2 className="text-2xl font-extrabold">על מה לא ניקח כסף</h2>
          <ul className="mt-5 grid gap-3 text-lg">
            {never.map((t) => <li key={t} className="flex gap-3"><span aria-hidden className="font-bold text-rose-400">✕</span>{t}</li>)}
          </ul>
        </section>

        <p className="mt-12 text-center"><Link href="/signup" className={`${btnPrimary} w-full sm:w-auto`}>הרשמה בחינם</Link></p>
      </main>
    </Shell>
  );
}
