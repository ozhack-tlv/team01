// The NearMe+ onboarding survey. Plain data + small functions, used by both the
// client form (src/app/onboarding/Survey.tsx) and the home page.
// The steps depend on the role (customer / provider) and on the categories chosen.

export type Role = "customer" | "provider";

export type Question = {
  id: string;
  label: string;
  type: "text" | "number" | "tel" | "textarea" | "single" | "multi";
  options?: string[];
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
};

export type Step = {
  id: string;
  emoji: string;
  title: string;
  subtitle?: string;
  questions: Question[];
};

export type Answers = Record<string, string | string[]>;

export type Category = { id: string; label: string; emoji: string };

export const categories: Category[] = [
  { id: "teachers", label: "מורים פרטיים", emoji: "📚" },
  { id: "sports", label: "מאמני ספורט", emoji: "🏅" },
  { id: "music", label: "מורים למוזיקה", emoji: "🎵" },
  { id: "languages", label: "מורים לשפות", emoji: "🌍" },
  { id: "programming", label: "תכנות", emoji: "💻" },
  { id: "design", label: "עיצוב גרפי", emoji: "🎨" },
  { id: "photo", label: "צילום", emoji: "📷" },
  { id: "video", label: "עריכת וידאו", emoji: "🎬" },
  { id: "babysitting", label: "בייביסיטר", emoji: "🧸" },
  { id: "dogs", label: "הליכת כלבים", emoji: "🐕" },
  { id: "gardening", label: "גינון", emoji: "🌱" },
  { id: "cleaning", label: "ניקיון", emoji: "🧼" },
  { id: "home", label: "עזרה בבית", emoji: "🏠" },
  { id: "teenjobs", label: "עבודות לנוער", emoji: "💼" },
  { id: "volunteering", label: "התנדבות", emoji: "🤝" },
  { id: "fitness", label: "כושר", emoji: "💪" },
  { id: "arts", label: "אומנות", emoji: "🖌️" },
  { id: "business", label: "עסקים", emoji: "📈" },
  { id: "tech", label: "טכנולוגיה", emoji: "🔧" },
  { id: "driving", label: "שיעורי נהיגה", emoji: "🚗" },
  { id: "other", label: "אחר", emoji: "✨" },
];

export const categoryById = (id: string) => categories.find((c) => c.id === id);

// ---- small helpers to keep the question lists short ----
const single = (id: string, label: string, options: string[], required = true): Question => ({
  id, label, type: "single", options, required,
});
const multi = (id: string, label: string, options: string[], required = true): Question => ({
  id, label, type: "multi", options, required,
});
const text = (id: string, label: string, placeholder?: string, required = false): Question => ({
  id, label, type: "text", placeholder, required,
});
const area = (id: string, label: string, placeholder?: string, required = false): Question => ({
  id, label, type: "textarea", placeholder, required,
});

const levels = ["מתחיל", "בינוני", "מתקדם"];
const school = ["חטיבה", "תיכון", "בגרות 5 יחידות", "אקדמי"];
const subjects = ["מתמטיקה", "אנגלית", "פיזיקה", "כימיה", "ביולוגיה", "מדעי המחשב", "עברית וספרות", "היסטוריה", "אחר"];
const langs = ["Python", "Java", "C#", "JavaScript", "פיתוח אתרים", "אחר"];
export const teachingStyles = ["הסבר מסודר עם דוגמאות", "המון תרגול", "שיחה ושאלות", "קצב מהיר ותמציתי"];
const yearsExp =["ללא ניסיון", "עד שנה", "1–3 שנים", "3 שנים ומעלה"];

// Questions that depend on the category. c = customer (what I need), p = provider (what I offer).
const perCategory: Record<string, { c: Question[]; p: Question[] }> = {
  teachers: {
    c: [
      multi("subjects", "באילו מקצועות אתם צריכים עזרה?", subjects),
      single("level", "מה הרמה?", school),
      single("style", "איך הכי נוח לכם ללמוד?", teachingStyles),
    ],
    p: [
      multi("style", "איך אתם מלמדים?", teachingStyles, false),
      multi("subjects", "אילו מקצועות אתם מלמדים?", subjects),
      multi("levels", "באיזו רמה?", school),
    ],
  },
  sports: {
    c: [
      multi("sport", "איזה ספורט?", ["כדורגל", "כדורסל", "טניס", "שחייה", "ריצה", "אומנויות לחימה", "התעמלות", "אחר"]),
      single("goal", "מה המטרה?", ["תחביב", "שיפור כושר", "הכנה לתחרות", "ירידה במשקל"]),
    ],
    p: [
      multi("sport", "איזה ספורט אתם מאמנים?", ["כדורגל", "כדורסל", "טניס", "שחייה", "ריצה", "אומנויות לחימה", "התעמלות", "אחר"]),
      single("level", "מה הרמה שלכם?", ["חובבני", "תחרותי", "מקצועי"]),
      multi("ages", "את מי אתם מאמנים?", ["ילדים", "נוער", "מבוגרים"]),
    ],
  },
  music: {
    c: [
      multi("instrument", "איזה כלי או שירה?", ["פסנתר", "גיטרה", "תופים", "כינור", "שירה", "חליל", "אחר"]),
      single("level", "מה הרמה שלכם?", levels),
    ],
    p: [
      multi("instrument", "אילו כלים אתם מלמדים?", ["פסנתר", "גיטרה", "תופים", "כינור", "שירה", "חליל", "אחר"]),
      multi("styles", "באילו סגנונות?", ["קלאסי", "פופ", "רוק", "ג׳אז", "מזרחי"]),
      single("years", "כמה שנים אתם מנגנים?", ["עד 3", "3–6", "6–10", "מעל 10"]),
    ],
  },
  languages: {
    c: [
      multi("language", "איזו שפה?", ["אנגלית", "ערבית", "צרפתית", "ספרדית", "רוסית", "גרמנית"]),
      single("goal", "מה המטרה?", ["שיחה", "בגרות", "מבחן או פסיכומטרי", "נסיעה"]),
    ],
    p: [
      multi("language", "אילו שפות אתם מלמדים?", ["אנגלית", "ערבית", "צרפתית", "ספרדית", "רוסית", "גרמנית"]),
      single("native", "האם זו שפת האם שלכם?", ["כן", "לא"]),
      text("certificate", "יש תעודה או ציון? (לא חובה)", "למשל: אנגלית 5 יחידות"),
    ],
  },
  programming: {
    c: [
      multi("lang", "באיזו שפה או תחום?", langs),
      single("level", "מה הרמה שלכם?", levels),
      single("goal", "מה המטרה?", ["בגרות", "פרויקט אישי", "תחביב"]),
    ],
    p: [
      multi("lang", "באילו שפות אתם מלמדים?", langs),
      single("level", "מה הרמה שלכם?", ["תיכון", "מתקדם", "אקדמי או מקצועי"]),
      text("project", "ספרו על פרויקט שבניתם", "למשל: אפליקציה לניהול משימות"),
    ],
  },
  design: {
    c: [multi("need", "מה אתם צריכים?", ["לוגו", "פוסטרים", "אתר", "מיתוג", "אחר"])],
    p: [
      multi("tools", "באילו כלים אתם עובדים?", ["Photoshop", "Illustrator", "Figma", "Canva"]),
      text("portfolio", "קישור לעבודות (לא חובה)", "https://"),
    ],
  },
  photo: {
    c: [single("event", "איזה צילום?", ["אירוע", "פורטרט", "מוצרים", "משפחה"])],
    p: [
      multi("types", "איזה צילום אתם עושים?", ["אירוע", "פורטרט", "מוצרים", "משפחה"]),
      text("equipment", "באיזה ציוד אתם מצלמים?", "למשל: Canon R6"),
    ],
  },
  video: {
    c: [multi("type", "איזה סרטון?", ["רילס וטיקטוק", "אירוע", "קליפ", "יוטיוב"])],
    p: [
      multi("tools", "באילו תוכנות אתם עורכים?", ["Premiere", "DaVinci", "CapCut", "Final Cut"]),
      single("turnaround", "תוך כמה זמן אתם מסיימים?", ["24 שעות", "3 ימים", "שבוע"]),
    ],
  },
  babysitting: {
    c: [
      single("kids", "כמה ילדים?", ["1", "2", "3 ומעלה"]),
      multi("ages", "באילו גילאים?", ["תינוקות", "1–3", "3–6", "6 ומעלה"]),
    ],
    p: [
      multi("ages", "עם אילו גילאים אתם עובדים?", ["תינוקות", "1–3", "3–6", "6 ומעלה"]),
      single("experience", "כמה ניסיון יש לכם?", yearsExp),
      single("firstAid", "האם עברתם קורס עזרה ראשונה?", ["כן", "לא"]),
    ],
  },
  dogs: {
    c: [
      single("dogs", "כמה כלבים?", ["1", "2", "3 ומעלה"]),
      single("size", "מה גודל הכלב?", ["קטן", "בינוני", "גדול"]),
      single("frequency", "באיזו תדירות?", ["חד־פעמי", "כמה פעמים בשבוע", "כל יום"]),
    ],
    p: [
      multi("size", "עם אילו כלבים אתם מרגישים בנוח?", ["קטן", "בינוני", "גדול"]),
      single("max", "כמה כלבים בהליכה אחת?", ["1", "2", "3 ומעלה"]),
      single("experience", "כמה ניסיון יש לכם?", yearsExp),
    ],
  },
  gardening: {
    c: [
      multi("need", "מה צריך לעשות?", ["גיזום", "עיצוב", "השקיה", "נטיעה"]),
      single("size", "מה גודל הגינה?", ["מרפסת", "קטנה", "גדולה"]),
    ],
    p: [
      multi("services", "אילו שירותים אתם נותנים?", ["גיזום", "עיצוב", "השקיה", "נטיעה"]),
      single("tools", "האם יש לכם ציוד משלכם?", ["כן", "לא"]),
    ],
  },
  cleaning: {
    c: [
      single("type", "מה לנקות?", ["דירה", "חדר", "אחרי אירוע", "משרד"]),
      single("rooms", "כמה חדרים?", ["1–2", "3", "4 ומעלה"]),
    ],
    p: [
      multi("services", "אילו שירותים אתם נותנים?", ["דירה", "חדר", "אחרי אירוע", "משרד"]),
      single("supplies", "האם אתם מביאים חומרי ניקוי?", ["כן", "לא"]),
    ],
  },
  home: {
    c: [multi("help", "איזו עזרה?", ["סידור", "קניות", "עזרה לקשישים", "הובלות קלות", "תיקונים קטנים"])],
    p: [
      multi("help", "במה אתם יכולים לעזור?", ["סידור", "קניות", "עזרה לקשישים", "הובלות קלות", "תיקונים קטנים"]),
      single("experience", "כמה ניסיון יש לכם?", yearsExp),
    ],
  },
  teenjobs: {
    c: [multi("job", "איזו עבודה?", ["משלוחים", "עבודה בחנות", "משרד או מעבדה", "סיוע באירועים"])],
    p: [
      multi("skills", "במה אתם טובים?", ["משלוחים", "עבודה בחנות", "משרד או מעבדה", "סיוע באירועים"]),
      single("experience", "כמה ניסיון יש לכם?", yearsExp),
    ],
  },
  volunteering: {
    c: [multi("area", "באיזה תחום?", ["קשישים", "ילדים", "חיות", "סביבה", "חינוך"])],
    p: [
      multi("area", "באיזה תחום אתם מתנדבים?", ["קשישים", "ילדים", "חיות", "סביבה", "חינוך"]),
      single("hours", "כמה שעות בחודש?", ["עד 5", "5–10", "10 ומעלה"]),
    ],
  },
  fitness: {
    c: [
      single("goal", "מה המטרה?", ["ירידה במשקל", "חיטוב", "בניית שריר", "סיבולת", "שיקום"]),
      single("level", "מה הרמה שלכם?", levels),
    ],
    p: [
      multi("specialty", "במה אתם מתמחים?", ["ירידה במשקל", "חיטוב", "בניית שריר", "סיבולת", "שיקום"]),
      single("certified", "האם יש לכם הסמכה?", ["כן", "לא"]),
    ],
  },
  arts: {
    c: [
      multi("type", "איזו אומנות?", ["ציור", "פיסול", "קרמיקה", "יצירה", "כתיבה"]),
      single("level", "מה הרמה שלכם?", levels),
    ],
    p: [
      multi("techniques", "באילו טכניקות אתם עובדים?", ["ציור", "פיסול", "קרמיקה", "יצירה", "כתיבה"]),
      single("materials", "האם אתם מספקים חומרים?", ["כן", "לא"]),
    ],
  },
  business: {
    c: [multi("need", "במה אתם צריכים עזרה?", ["תוכנית עסקית", "שיווק", "רשתות חברתיות", "חשבונאות", "ייעוץ"])],
    p: [
      multi("expertise", "מה ההתמחות שלכם?", ["תוכנית עסקית", "שיווק", "רשתות חברתיות", "חשבונאות", "ייעוץ"]),
      text("background", "ספרו על ניסיון רלוונטי", "למשל: ניהלתי חנות אונליין"),
    ],
  },
  tech: {
    c: [multi("problem", "איזו בעיה?", ["מחשב", "טלפון", "רשת", "תוכנה", "ייעוץ לרכישה"])],
    p: [
      multi("skills", "במה אתם מטפלים?", ["מחשב", "טלפון", "רשת", "תוכנה", "ייעוץ לרכישה"]),
      text("certificates", "יש הסמכות או קורסים? (לא חובה)"),
    ],
  },
  driving: {
    c: [
      single("gear", "איזה רכב?", ["ידני", "אוטומטי"]),
      single("stage", "באיזה שלב אתם?", ["לפני תיאוריה", "אחרי תיאוריה", "לפני טסט"]),
    ],
    p: [
      multi("gear", "על איזה רכב אתם מלמדים?", ["ידני", "אוטומטי"]),
      single("years", "כמה שנים יש לכם רישיון?", ["עד 3", "3–10", "10 ומעלה"]),
    ],
  },
  other: {
    c: [area("describe", "תארו מה אתם מחפשים", "ספרו במילים שלכם...", true)],
    p: [area("describe", "איזה שירות אתם מציעים?", "ספרו במילים שלכם...", true)],
  },
};

export const days = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const hours = ["בוקר (8–12)", "צהריים (12–16)", "אחר הצהריים (16–20)", "ערב (20–22)", "גמיש"];

const basicsStep = (provider: boolean): Step => ({
  id: "basics",
  emoji: "📍",
  title: "קצת עליכם",
  subtitle: provider ? "כדי שלקוחות קרובים ימצאו אתכם" : "כדי שנמצא לכם מי שקרוב אליכם",
  questions: [
    { id: "age", label: "בני כמה אתם?", type: "number", min: 6, max: 99, required: true, placeholder: "16" },
    text("city", "באיזו עיר אתם גרים?", "תל אביב", true),
    text("neighborhood", "באיזו שכונה?", "למשל: נווה צדק", true),
    ...(provider ? [text("workArea", "באילו אזורים אתם מוכנים לעבוד?", "למשל: מרכז העיר וצפון", true)] : []),
  ],
});

const phoneStep = (provider: boolean): Step => ({
  id: "contact",
  emoji: "📱",
  title: provider ? "איך ליצור קשר?" : "איך ליצור קשר, ואיפה אתם לומדים?",
  questions: [
    { id: "phone", label: "מספר טלפון", type: "tel", required: true, placeholder: "050-0000000" },
    ...(provider
      ? []
      : [
          text("school", "באיזה בית ספר אתם לומדים?", "למשל: עמוס עוז", true),
          single("grade", "באיזו כיתה?", ["ז׳", "ח׳", "ט׳", "י׳", "י״א", "י״ב", "אחר"]),
          text("major", "איזו מגמה? (לא חובה)", "למשל: מדעי המחשב"),
        ]),
  ],
});

// A provider who is a business looking for employees (job board) instead of a teacher / coach.
export const BUSINESS_KIND = "עסק שמחפש עובדים";
export const businessTypes = ["קיוסק / מכולת", "קפה / מסעדה", "חנות", "מכון כושר / ספורט", "מועדון / פעילות לילדים", "אחר"];

const kindStep: Step = {
  id: "kind",
  emoji: "🧭",
  title: "מה אתם?",
  subtitle: "אפשר להציע שירות (מורה, מאמן, בייביסיטר...) או לפרסם משרות כעסק",
  questions: [single("kind", "בחרו", ["נותן שירות (מורה, מאמן ועוד)", BUSINESS_KIND])],
};

const businessSteps: Step[] = [
  {
    id: "biz",
    emoji: "🏪",
    title: "פרטי העסק",
    subtitle: "כך בני נוער יכירו את העסק לפני שהם מגישים מועמדות",
    questions: [
      text("bizName", "שם העסק", "למשל: קפה השכונה", true),
      single("bizType", "סוג העסק", businessTypes),
      text("city", "באיזו עיר?", "תל אביב", true),
      text("neighborhood", "באיזו שכונה?", "למשל: נווה צדק", true),
      text("address", "כתובת (רחוב ומספר)", "למשל: דיזנגוף 10"),
      { id: "phone", label: "טלפון ליצירת קשר", type: "tel", required: true, placeholder: "050-0000000" },
      area("bio", "ספרו על העסק בכמה משפטים", "מה העסק עושה ואיך האווירה אצלכם", true),
    ],
  },
];

export const isBusinessAnswers = (a: Answers) => a.kind === BUSINESS_KIND;

export function stepsFor(role: Role, answers: Answers): Step[] {
  if (role === "customer") {
    const chosen = (Array.isArray(answers.categories) ? answers.categories : []).filter((c) => perCategory[c]);
    return [
      basicsStep(false),
      phoneStep(false),
      {
        id: "looking",
        emoji: "🔎",
        title: "מה אתם מחפשים?",
        subtitle: "אפשר לבחור כמה תחומים. נשאל רק שאלות שקשורות אליהם",
        questions: [
          { id: "categories", label: "בחרו תחום אחד או יותר", type: "multi", required: true, options: categories.map((c) => c.id) },
          single("mode", "אונליין או פיזי?", ["אונליין", "פיזי", "שניהם"]),
        ],
      },
      ...chosen.map((c): Step => ({
        id: `cat-${c}`,
        emoji: categoryById(c)?.emoji ?? "✨",
        title: categoryById(c)?.label ?? c,
        subtitle: "כדי שנתאים לכם את האדם הנכון",
        questions: perCategory[c].c.map((q) => ({ ...q, id: `${c}.${q.id}` })),
      })),
      {
        id: "budget",
        emoji: "💰",
        title: "תקציב",
        questions: [single("budget", "כמה אתם מוכנים לשלם לשעה?", ["עד 50 ₪", "50 עד 100 ₪", "100 עד 150 ₪", "מעל 150 ₪", "עדיין לא יודעים"])],
      },
      {
        id: "interests",
        emoji: "🎯",
        title: "מתי נוח לכם?",
        subtitle: "נציג קודם את מי שפנוי בזמנים שלכם",
        questions: [
          multi("days", "באילו ימים אתם פנויים?", days),
          single("hours", "באילו שעות?", hours),
        ],
      },
    ];
  }

  if (isBusinessAnswers(answers)) return [kindStep, ...businessSteps];
  const profession = typeof answers.profession === "string" ? answers.profession : "";
  return [
    kindStep,
    basicsStep(true),
    phoneStep(true),
    {
      id: "profession",
      emoji: "🧭",
      title: "מה המקצוע שלכם?",
      subtitle: "לפי הבחירה נשאל שאלות מתאימות",
      questions: [
        { id: "profession", label: "בחרו תחום עיקרי", type: "single", required: true, options: categories.map((c) => c.id) },
      ],
    },
    ...(perCategory[profession]
      ? [
          {
            id: `cat-${profession}`,
            emoji: categoryById(profession)?.emoji ?? "✨",
            title: categoryById(profession)?.label ?? profession,
            subtitle: "ספרו לנו על המקצוע",
            questions: perCategory[profession].p.map((q) => ({ ...q, id: `${profession}.${q.id}` })),
          } satisfies Step,
        ]
      : []),
    {
      id: "about",
      emoji: "✍️",
      title: "ניסיון ועוד קצת עליכם",
      questions: [
        single("experience", "כמה ניסיון כללי יש לכם?", yearsExp),
        area("bio", "ספרו על עצמכם בכמה משפטים", "מי אתם, מה מיוחד בכם, ולמה כדאי לבחור בכם", true),
        multi("languages", "באילו שפות אתם מדברים?", ["עברית", "אנגלית", "ערבית", "רוסית", "צרפתית", "אחר"]),
      ],
    },
    {
      id: "price",
      emoji: "💰",
      title: "מחיר ואופן העבודה",
      questions: [
        { id: "price", label: "מחיר לשעה (₪)", type: "number", min: 0, max: 2000, required: true, placeholder: "80" },
        single("mode", "אונליין או פיזי?", ["אונליין", "פיזי", "שניהם"]),
      ],
    },
    {
      id: "availability",
      emoji: "🗓️",
      title: "מתי אתם פנויים?",
      questions: [multi("days", "באילו ימים?", days), single("hours", "באילו שעות?", hours)],
    },
  ];
}

// Value labels for the question whose options are category ids (rendered as chips with emoji).
export const categoryOptionIds = categories.map((c) => c.id);

// Bookable start times derived from a provider's "available hours" answer.
const hourRanges: Record<string, [number, number]> = {
  "בוקר (8–12)": [8, 11],
  "צהריים (12–16)": [12, 15],
  "אחר הצהריים (16–20)": [16, 19],
  "ערב (20–22)": [20, 21],
  "גמיש": [8, 21],
};

export function slotsFor(hoursAnswer: string): string[] {
  const [from, to] = hourRanges[hoursAnswer] ?? hourRanges["גמיש"];
  const out: string[] = [];
  for (let h = from; h <= to; h++) out.push(`${String(h).padStart(2, "0")}:00`);
  return out;
}

// Hebrew weekday name of a YYYY-MM-DD date (matches the `days` list).
export function dayNameOf(date: string): string {
  return days[new Date(`${date}T12:00:00Z`).getUTCDay()];
}

// The profession-specific questions a provider answered (for showing on their profile).
export const providerQuestions = (category: string): Question[] => perCategory[category]?.p ?? [];

// Safe readers for saved answers.
export const str = (a: Answers, key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
export const list = (a: Answers, key: string) => (Array.isArray(a[key]) ? (a[key] as string[]) : []);
