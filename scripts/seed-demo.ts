// Demo data for NearMe+: fake providers in every category (PER_CATEGORY each), with reviews.
// Run:  npm run seed:demo      (safe to re-run: it replaces the previous demo data)
// Demo users are marked is_demo = true and can't sign in (no valid password).
import { neon } from "@neondatabase/serverless";
import { g } from "../src/lib/gender.ts";
import { categories, days, providerQuestions } from "../src/lib/survey.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing (run with --env-file=.env.local)");
const sql = neon(url);

const PER_CATEGORY = 8; // fake providers per category

// Small deterministic random generator so every run creates the same people.
let state = 20260617;
const rnd = () => {
  state = (state * 1664525 + 1013904223) % 4294967296;
  return state / 4294967296;
};
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
const pickN = <T,>(arr: T[], n: number): T[] => {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
  return out;
};

const firstNames = ["נועה", "איתי", "מיה", "יונתן", "שירה", "אורי", "תמר", "דניאל", "הילה", "עידו", "ליה", "רועי", "אלה", "גיא", "יעל", "נדב", "רוני", "אדם", "מאיה", "עומרי", "דנה", "אביב", "ספיר", "ליאור", "טליה", "אריאל", "נועם", "שני", "בר", "אמיר", "גל", "מור", "יובל", "קרן", "אלון", "הדס", "עמית", "רות", "תומר", "ענת", "ניר", "לילך"];
const femaleNames = new Set(["נועה", "מיה", "שירה", "תמר", "הילה", "ליה", "אלה", "יעל", "מאיה", "דנה", "ספיר", "טליה", "שני", "מור", "קרן", "הדס", "רות", "ענת", "לילך", "רוני"]);
const lastNames = ["כהן", "לוי", "מזרחי", "פרץ", "ביטון", "אברהם", "פרידמן", "אזולאי", "דהן", "אוחיון", "גולן", "שמעון", "חדד", "בן דוד", "רוזן", "קפלן", "סגל", "אשכנזי", "נחום", "שפירא", "ברק", "טל"];
const places: [string, string][] = [
  ["תל אביב", "נווה צדק"], ["תל אביב", "פלורנטין"], ["תל אביב", "הצפון הישן"], ["תל אביב", "יפו"],
  ["רמת גן", "מרכז"], ["גבעתיים", "בורוכוב"], ["הרצליה", "הרצליה פיתוח"], ["חולון", "קריית שרת"], ["בת ים", "רמת הנשיא"], ["פתח תקווה", "כפר גנים"],
];
const experience = ["ללא ניסיון", "עד שנה", "1–3 שנים", "3 שנים ומעלה"];
const hoursList = ["בוקר (8–12)", "צהריים (12–16)", "אחר הצהריים (16–20)", "ערב (20–22)", "גמיש"];

const intro = [
  "היי! אני אוהב/ת ללמד וליצור קשר טוב עם כל לקוח.",
  "סבלני/ת, מסודר/ת ודייק/ית. תמיד מגיע/ה מוכן/ה.",
];
const phrase: Record<string, string> = {
  teachers: "מסביר/ה בצורה פשוטה, עם הרבה דוגמאות ותרגול עד שמבינים.",
  sports: "מאמן/ת עם מוטיבציה גבוהה. אימונים כיפיים שמתאימים לכל רמה.",
  music: "מלמד/ת מנגינות אמיתיות כבר מהשיעור הראשון, בלי לוותר על הכיף.",
  languages: "לומדים לדבר באמת: שיחה, אוצר מילים והכנה לבגרות.",
  programming: "בונים יחד פרויקטים אמיתיים ולומדים לחשוב כמו מתכנתים.",
  design: "מעצב/ת לוגואים, פוסטרים ומיתוג שנראים מקצועיים.",
  photo: "צילום טבעי ונעים, והתוצאות מגיעות מהר.",
  video: "עריכה חדה ודינמית לרילס, אירועים ופרויקטים אישיים.",
  babysitting: "אחראי/ת, אוהב/ת ילדים ויודע/ת להפוך כל ערב למשחק.",
  dogs: "מטייל/ת עם כלבים כל יום, בסבלנות ובאהבה גדולה.",
  gardening: "גינה מטופחת בלי כאב ראש: גיזום, השקיה ועיצוב.",
  cleaning: "ניקיון יסודי ומסודר, עם תשומת לב לפרטים הקטנים.",
  home: "עוזר/ת בכל מה שצריך בבית: סידורים, קניות והובלות קלות.",
  teenjobs: "נער/ה אחראי/ת שמוכן/ה לעבוד קשה ולהגיע בזמן.",
  volunteering: "מתנדב/ת פעיל/ה שאוהב/ת לעזור לקהילה.",
  fitness: "אימונים מותאמים אישית, בלי כוכבים, עם תוצאות.",
  arts: "יצירה זה כיף: מלמד/ת טכניקות פשוטות לכל גיל.",
  business: "עוזר/ת לרעיון עסקי להפוך לתוכנית ברורה.",
  tech: "פותר/ת תקלות במחשב ובטלפון ומסביר/ה בסבלנות.",
  driving: "שיעורי נהיגה רגועים ובטוחים, עד שעוברים טסט.",
  other: "שירות אישי ומותאם בדיוק למה שאתם צריכים.",
};
const priceRange: Record<string, [number, number]> = {
  teachers: [70, 110], sports: [80, 140], music: [80, 130], languages: [70, 110], programming: [90, 150],
  design: [80, 140], photo: [120, 250], video: [100, 200], babysitting: [40, 60], dogs: [30, 50],
  gardening: [60, 100], cleaning: [50, 90], home: [40, 70], teenjobs: [30, 50], volunteering: [0, 0],
  fitness: [90, 160], arts: [70, 120], business: [100, 200], tech: [70, 120], driving: [140, 190], other: [60, 100],
};
const canned: Record<string, string> = {
  achievement: "מתמטיקה 5 יחידות, ציון 95",
  certificate: "אנגלית 5 יחידות, ציון 96",
  project: "אפליקציה לניהול משימות",
  portfolio: "https://example.com/portfolio",
  equipment: "Canon R6",
  background: "ניהלתי חנות אונליין קטנה",
  certificates: "קורס מקצועי של שנה",
};

const reviewers = ["דנה כ׳", "יוסי ל׳", "מאיה ר׳", "אורי ש׳", "נועה ב׳", "תמר א׳", "רון ד׳", "שירה מ׳", "גיא פ׳", "ליאור ה׳", "הדר ט׳", "עומר ג׳"];
const goodComments = [
  "מדהים! הסביר/ה בצורה ברורה ובסבלנות. ממליצים בחום.",
  "הגיע/ה בזמן, מקצועי/ת ונעים/ה. נחזור בהזמנה הבאה.",
  "שירות מעולה ומחיר הוגן. בדיוק מה שחיפשנו.",
  "תקשורת קלה ומהירה, והתוצאה עלתה על הציפיות.",
  "אחראי/ת ומסור/ה. כולם נהנו מאוד.",
  "חוויה נהדרת מההתחלה ועד הסוף.",
  "בדיוק מה שהיינו צריכים, תודה רבה!",
  "אדם נעים עם גישה מצוינת. מומלץ.",
];
const okComments = ["היה טוב, אבל איחר/ה קצת בתחילת השיעור.", "בסך הכול בסדר, אפשר לשפר את התיאום מראש."];
const replies = ["תודה רבה על המילים החמות! היה כיף 🙏", "שמח/ה לשמוע, מחכה לפגוש אותך שוב!"];

const clamp = (n: number) => Math.max(3, Math.min(5, n));
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();

type Rev = { reviewer_name: string; rating: number; comment: string; recommend: boolean; professionalism: number; communication: number; price: number; punctuality: number; provider_reply: string | null; created_at: string };

function makeAnswers(cat: string, index: number, gender: "male" | "female"): Record<string, string | string[]> {
  const [city, neighborhood] = pick(places);
  const [lo, hi] = priceRange[cat];
  const a: Record<string, string | string[]> = {
    age: String(16 + Math.floor(rnd() * 9)),
    city,
    neighborhood,
    workArea: `${city} והסביבה`,
    phone: `050-${String(1000000 + Math.floor(rnd() * 8999999))}`,
    profession: cat,
    experience: pick(experience),
    bio: g(`${intro[index % intro.length]} ${phrase[cat]}`, gender),
    languages: ["עברית", ...(rnd() > 0.4 ? ["אנגלית"] : [])],
    price: String(lo === hi ? 0 : Math.round((lo + rnd() * (hi - lo)) / 5) * 5),
    mode: pick(["אונליין", "פיזי", "שניהם"]),
    days: pickN(days, 3 + Math.floor(rnd() * 3)),
    hours: pick(hoursList),
  };
  for (const q of providerQuestions(cat)) {
    const key = `${cat}.${q.id}`;
    if (q.type === "single") a[key] = pick(q.options ?? [""]);
    else if (q.type === "multi") a[key] = pickN(q.options ?? [], 1 + Math.floor(rnd() * 2));
    else a[key] = canned[q.id] ?? (q.type === "textarea" ? phrase[cat] : "ניסיון מעשי בתחום");
  }
  return a;
}

function makeReviews(count: number, gender: "male" | "female"): Rev[] {
  const out: Rev[] = [];
  for (let i = 0; i < count; i++) {
    const rating = pick([5, 5, 5, 4, 4, 5, 3, 5]);
    out.push({
      reviewer_name: pick(reviewers),
      rating,
      comment: g(rating >= 4 ? pick(goodComments) : pick(okComments), gender),
      recommend: rating >= 4,
      professionalism: clamp(rating + (rnd() > 0.5 ? 0 : 1)),
      communication: clamp(rating + (rnd() > 0.5 ? 0 : 1)),
      price: clamp(rating - (rnd() > 0.7 ? 1 : 0)),
      punctuality: clamp(rating + (rnd() > 0.6 ? 0 : 1)),
      provider_reply: rnd() < 0.3 ? g(pick(replies), gender) : null,
      created_at: daysAgo(3 + Math.floor(rnd() * 150)),
    });
  }
  return out;
}

console.log("Removing old demo data...");
await sql.query("delete from users where is_demo = true");

let n = 0;
const jobs: (() => Promise<void>)[] = [];
for (const c of categories) {
  for (let i = 0; i < PER_CATEGORY; i++) {
    const first = firstNames[n % firstNames.length];
    const last = lastNames[(n * 7 + Math.floor(n / firstNames.length)) % lastNames.length];
    const gender = femaleNames.has(first) ? "female" : "male";
    const answers = makeAnswers(c.id, i, gender);
    // Some providers are brand new (no reviews yet) so the demo shows both cases.
    const reviews = n % 7 === 3 ? [] : makeReviews(2 + Math.floor(rnd() * 5), gender);
    const idx = n;
    jobs.push(async () => {
      const rows = await sql.query(
        `insert into users (first_name, last_name, username, email, password_hash, role, verified, is_demo, created_at, gender)
         values ($1, $2, $3, $4, '!', 'provider', $5, true, $6, $7) returning id`,
        [first, last, `demo_${c.id}_${i + 1}`, `demo_${idx}@demo.invalid`, idx % 2 === 0, daysAgo(10 + Math.floor(rnd() * 200)), gender],
      );
      const id = rows[0].id;
      await sql.query("insert into profiles (user_id, answers) values ($1, $2::jsonb)", [id, JSON.stringify(answers)]);
      if (reviews.length) {
        await sql.query(
          `insert into reviews (provider_id, reviewer_name, rating, comment, recommend, professionalism, communication, price, punctuality, provider_reply, created_at)
           select $1, r.reviewer_name, r.rating, r.comment, r.recommend, r.professionalism, r.communication, r.price, r.punctuality, r.provider_reply, r.created_at
           from jsonb_to_recordset($2::jsonb) as r(reviewer_name text, rating int, comment text, recommend boolean, professionalism int, communication int, price int, punctuality int, provider_reply text, created_at timestamptz)`,
          [id, JSON.stringify(reviews)],
        );
      }
    });
    n++;
  }
}

// Run a few at a time to keep it fast but gentle.
for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map((j) => j()));

const count = await sql.query("select count(*)::int as c from users where is_demo = true");
console.log(`Done: ${count[0].c} demo providers created.`);
