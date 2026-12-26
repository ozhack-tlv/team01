import Link from "next/link";
import { Suspense } from "react";
import { AdPlayer } from "@/components/AdPlayer";
import { AuthRedirect } from "@/components/AuthRedirect";
import { btnGhost, btnPrimary, NearMeLogo, Shell } from "@/components/nearme";
import { siteAd } from "@/lib/video";

const audiences = [
  { icon: "🎓", title: "מחפשים עזרה", text: "מורה פרטי, מאמן, בייביסיטר או מי שיוציא את הכלב. רואים אחוז התאמה ומבינים למה.", color: "bg-violet-100" },
  { icon: "🧑‍🏫", title: "נותנים שירות", text: "פרופיל אחד עם מחיר, ימים פנויים וביקורות. התלמידים מהשכונה פונים אליכם.", color: "bg-sky-100" },
  { icon: "💼", title: "בני נוער שרוצים לעבוד", text: "משרות מעסקים שהצוות אימת, לפי הגיל שלכם ובשכר שמעל המינימום לנוער.", color: "bg-amber-100" },
  { icon: "🏪", title: "עסקים בשכונה", text: "מפרסמים משרה, רואים מי הגיש ומזמינים לראיון בשיחת וידאו.", color: "bg-emerald-100" },
];

const steps = [
  { title: "עונים על שאלון קצר", text: "מה מחפשים, איפה גרים, מתי נוח וכמה רוצים לשלם." },
  { title: "בוחרים מהמתאימים", text: "הכי מתאימים למעלה, עם ביקורות, ציון אמון ומרחק מהבית." },
  { title: "מדברים וקובעים", text: "צ׳אט או שיחת וידאו באתר, בלי למסור מספר טלפון. ואז בוחרים יום ושעה." },
];

const safety = [
  "בני נוער רואים רק עסקים שהצוות אימת",
  "מתחת לגיל 18 מגישים מועמדות רק באישור הורים",
  "אפשר לדווח על כל מורה, עסק או משרה",
  "כל שיחה עם עסק מתחילה בכללי בטיחות",
];

// Example of a match, drawn with plain HTML so it stays sharp and loads at once.
function MatchPreview() {
  return (
    <div role="img" aria-label="דוגמה לכרטיס של מורה באתר: 94 אחוז התאמה" className="relative mx-auto w-full max-w-sm">
      <div aria-hidden className="absolute inset-0 translate-x-5 translate-y-5 rounded-[2rem] bg-gradient-to-br from-indigo-500 to-fuchsia-500 opacity-90" />
      <div aria-hidden className="relative rounded-[2rem] bg-white p-6 text-start shadow-2xl shadow-violet-500/20">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-2xl font-extrabold text-white">י</span>
          <div>
            <p className="text-xl font-extrabold">יובל, מורה לגיטרה</p>
            <p className="text-slate-500">📍 נווה צדק, 6 דקות הליכה</p>
          </div>
        </div>
        <div className="mt-5 flex items-baseline justify-between font-bold">
          <span>התאמה אליכם</span>
          <span className="text-3xl font-extrabold text-violet-700">94%</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-violet-100">
          <div className="nm-grow h-full w-[94%] rounded-full bg-gradient-to-l from-indigo-500 to-fuchsia-500" />
        </div>
        <ul className="mt-5 grid gap-2 text-slate-700">
          <li>✅ מלמד מתחילים</li>
          <li>✅ פנוי בימי שלישי אחר הצהריים</li>
          <li>✅ ₪90 לשעה, בתוך התקציב</li>
        </ul>
        <p className="mt-5 rounded-2xl bg-slate-100 p-3 text-slate-700">💬 היי! מתחילים משיר שאתם אוהבים?</p>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <Shell>
      <Suspense>
        <AuthRedirect />
      </Suspense>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <NearMeLogo />
        <Link href="/signin" className="rounded-xl px-4 py-2.5 font-semibold text-slate-700 hover:bg-white/70">כניסה</Link>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 pb-16">
        <section className="grid items-center gap-12 pb-6 pt-6 md:grid-cols-2 md:pt-14">
          <div className="animate-fade-up">
            <h1 className="text-balance text-4xl font-extrabold leading-tight sm:text-6xl sm:leading-[1.1]">
              מורה, עזרה או עבודה ראשונה. <span className="text-violet-700">בשכונה שלכם.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-slate-600 sm:text-xl">
              עונים על שאלון קצר, ו־<bdi dir="ltr">NearMe+</bdi> מראה מי מתאים לכם, כמה הוא קרוב וכמה זה עולה.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className={btnPrimary}>הרשמה בחינם</Link>
              <a href="#video" className={btnGhost}>▶ לסרטון</a>
            </div>
          </div>
          <div className="animate-fade-up pe-5 [animation-delay:150ms] md:pe-0">
            <MatchPreview />
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-3xl font-extrabold">למי זה מתאים?</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map((a) => (
              <li key={a.title} className={`rounded-3xl p-6 ${a.color}`}>
                <span aria-hidden className="text-4xl">{a.icon}</span>
                <h3 className="mt-3 text-xl font-extrabold">{a.title}</h3>
                <p className="mt-2 leading-7 text-slate-700">{a.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-20 grid items-center gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">איך זה עובד?</h2>
            <ol className="mt-6 grid gap-6">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-700 text-xl font-extrabold text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-xl font-extrabold">{s.title}</h3>
                    <p className="mt-1 leading-7 text-slate-600">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div id="video" className="scroll-mt-6"><AdPlayer script={siteAd} /></div>
        </section>

        <section className="mt-20 rounded-[2rem] bg-slate-900 p-7 text-white sm:p-12">
          <h2 className="text-3xl font-extrabold">🛡️ בטוח גם לבני נוער</h2>
          <ul className="mt-6 grid gap-4 text-lg sm:grid-cols-2">
            {safety.map((t) => (
              <li key={t} className="flex gap-3"><span aria-hidden className="font-bold text-emerald-400">✓</span>{t}</li>
            ))}
          </ul>
        </section>

        <section className="mt-20 text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl">את מי אתם מחפשים?</h2>
          <Link href="/signup" className={`${btnPrimary} mt-6 w-full sm:w-auto`}>הרשמה בחינם</Link>
        </section>
      </main>

      <footer className="border-t border-slate-200 px-6 py-6 text-center text-slate-600">
        <nav aria-label="קישורים נוספים" className="flex flex-wrap justify-center gap-x-6 gap-y-1">
          <Link href="/business-model" className="py-2 font-semibold hover:underline">איך אנחנו מרוויחים</Link>
          <Link href="/terms" className="py-2 font-semibold hover:underline">תנאי שימוש ופרטיות</Link>
        </nav>
        <p className="mt-2 text-sm">פרויקט של תלמידי תיכון עמוס עוז, תל אביב. חלק מנותני השירות והמשרות באתר הם דוגמאות.</p>
      </footer>
    </Shell>
  );
}
