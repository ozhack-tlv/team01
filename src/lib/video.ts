// Builds the script of a provider's promo video. Pure functions, used on the server (saving)
// and in the browser (live preview).
import type { DemoKind } from "@/components/adDemos";
import type { Gender } from "@/lib/gender";

export const themes = {
  violet: { label: "סגול", from: "#4f46e5", via: "#7c3aed", to: "#c026d3", accent: "#fde68a" },
  ocean: { label: "ים", from: "#0284c7", via: "#4f46e5", to: "#7c3aed", accent: "#a5f3fc" },
  sunset: { label: "שקיעה", from: "#f59e0b", via: "#ef4444", to: "#be185d", accent: "#fef08a" },
  forest: { label: "יער", from: "#059669", via: "#0891b2", to: "#4f46e5", accent: "#bbf7d0" },
} as const;

export type ThemeKey = keyof typeof themes;
export const isTheme = (t: string): t is ThemeKey => t in themes;

export type Scene = { title: string; text: string; emoji: string; seconds: number; big?: string; say?: string; shot?: string; montage?: string[]; demo?: DemoKind };

export type VideoScript = {
  name: string;
  profession: string;
  theme: ThemeKey;
  voice: Gender;
  scenes: Scene[];
  cta?: string; // text of the button on the last scene
  intro?: "logo"; // first scene shows the NearMe+ logo instead of an avatar
};

export type VideoInput = {
  firstName: string;
  professionTitle: string; // already in the right gender, e.g. "מורה פרטית"
  emoji: string;
  city: string;
  price: string;
  mode: string;
  highlights: string[]; // what the provider teaches / offers
  prompt: string; // what the provider wants to say in the video, spoken as written
  theme: ThemeKey;
  voice: Gender;
};

const promptTitles = ["מה מיוחד אצלי", "ככה זה עובד", "למה לבחור בי", "עוד משהו קטן"];
const promptEmojis = ["⭐", "🎯", "💡", "🚀"];

// Minimum time a scene stays on screen (the narration can make it longer).
const duration = (text: string) => Math.round(Math.max(2.8, text.split(/\s+/).length * 0.5 + 1.2) * 10) / 10;

export function buildScript(i: VideoInput): VideoScript {
  const scenes: Scene[] = [];
  const add = (title: string, text: string, emoji: string, big?: string) =>
    scenes.push({ title, text, emoji, seconds: duration(text), ...(big ? { big } : {}) });

  add("שלום!", `היי, אני ${i.firstName}! ${i.professionTitle}${i.city ? ` ב${i.city}` : ""}.`, i.emoji);

  if (i.highlights.length) {
    add("מה לומדים אצלי?", `אצלי לומדים ${i.highlights.slice(0, 4).join(", ")}.`, "📚");
  }

  // The provider's own words, one scene per sentence, exactly as written.
  const sentences = i.prompt
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter((s) => s.length > 2)
    .slice(0, 4);
  sentences.forEach((s, n) => add(promptTitles[n % promptTitles.length], s.slice(0, 140), promptEmojis[n % promptEmojis.length]));

  const price = Number(i.price);
  const mode = i.mode ? (i.mode === "שניהם" ? "אונליין או פיזי" : i.mode) : "";
  add(
    "מחיר והזמנה",
    `${price > 0 ? `שיעור ב-${price} שקלים לשעה` : "בחינם"}${mode ? `, ${mode}` : ""}.`,
    "💰",
    price > 0 ? `₪${price}` : "חינם",
  );
  add("מחכים לכם!", "קבעו שיעור עכשיו ב-NearMe פלוס.", "📅");

  return { name: i.firstName, profession: i.professionTitle, theme: i.theme, voice: i.voice, scenes };
}

export const totalSeconds = (s: VideoScript) => s.scenes.reduce((n, sc) => n + sc.seconds, 0);

// Validates a script that came from the database / a client (shape and sizes only).
export function sanitizeScript(raw: unknown): VideoScript | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.scenes) || typeof r.theme !== "string" || !isTheme(r.theme)) return null;
  const scenes: Scene[] = [];
  for (const sc of r.scenes.slice(0, 10)) {
    const s = sc as Record<string, unknown>;
    if (typeof s.title !== "string" || typeof s.text !== "string" || typeof s.emoji !== "string") return null;
    scenes.push({
      title: s.title.slice(0, 60),
      text: s.text.slice(0, 200),
      emoji: s.emoji.slice(0, 8),
      seconds: Math.min(12, Math.max(2, Number(s.seconds) || 4)),
      ...(typeof s.big === "string" && s.big ? { big: s.big.slice(0, 12) } : {}),
      ...(typeof s.shot === "string" && /^\/ad\/[a-z]+\.(png|webp)$/.test(s.shot) ? { shot: s.shot } : {}),
      ...(Array.isArray(s.montage) ? { montage: s.montage.filter((m): m is string => typeof m === "string" && /^\/ad\/[a-z]+\.(png|webp)$/.test(m)).slice(0, 6) } : {}),
      ...(typeof s.say === "string" && s.say ? { say: s.say.slice(0, 200) } : {}),
    });
  }
  if (!scenes.length) return null;
  return {
    name: String(r.name ?? "").slice(0, 40),
    profession: String(r.profession ?? "").slice(0, 60),
    theme: r.theme,
    voice: r.voice === "male" ? "male" : "female",
    scenes,
    ...(typeof r.cta === "string" && r.cta ? { cta: r.cta.slice(0, 24) } : {}),
    ...(r.intro === "logo" ? { intro: "logo" as const } : {}),
  };
}

// The fixed explainer ad of the site itself (shown on the home page). Neutral plural Hebrew.
export const siteAd: VideoScript = {
  name: "",
  profession: "",
  theme: "ocean",
  voice: "female",
  intro: "logo",
  cta: "הצטרפו עכשיו ←",
  scenes: [
    { title: "ברוכים הבאים", text: "שלום, וברוכים הבאים לאתר NearMe+", say: "שלום, וברוכים הבאים, לניר מי פלוס.", emoji: "📍", seconds: 3.5 },
    { title: "מכירים את זה?", text: "מחפשים מורה פרטי, מאמן או בייביסיטר, ולא יודעים למי לסמוך?", emoji: "🤔", seconds: 5.5 },
    { title: "פתרון אחד", text: "כאן מוצאים נותני שירות מהשכונה, במקום אחד ובעברית.", emoji: "🧩", seconds: 5, shot: "/ad/categories.png" },
    { title: "נרשמים בדקה", text: "נרשמים, עונים על שאלון קצר שמותאם לתחום, ואנחנו מכירים אתכם.", emoji: "📝", seconds: 5.5, shot: "/ad/survey.png" },
    { title: "התאמה אישית", text: "האתר מראה מי מתאים לכם, עם אחוז התאמה, ומסביר למה.", emoji: "🎯", seconds: 6, demo: "search" },
    { title: "הכול על הכרטיס", text: "בכל כרטיס רואים מחיר, דירוג, ציון אמון ותג אימות.", emoji: "🪪", seconds: 5, shot: "/ad/cards.png" },
    { title: "מסננים בקלות", text: "מסננים לפי מגדר, מרחק ואחוז התאמה, ורואים רק את מי שבאמת מתאים.", emoji: "🎛️", seconds: 6.5, demo: "filters" },
    { title: "מי קרוב אליכם", text: "במפה רואים מי קרוב, כמה זה עולה, וכמה כוכבים יש לו.", emoji: "🗺️", seconds: 6, demo: "map" },
    { title: "אפשר לסמוך", text: "ציון אמון מורכב משיעורים, ביקורות, זמן תגובה ואימות זהות, ולא רק מכוכבים.", emoji: "🛡️", seconds: 6.5, demo: "trust" },
    { title: "שואלים ומקבלים", text: "יש שאלה? כותבים בצ׳אט, ומקבלים תשובה מיד.", emoji: "💬", seconds: 6.5, demo: "chat" },
    { title: "קובעים בלחיצה", text: "בוחרים יום ושעה, המורה מאשר, ומשלמים בקלות.", emoji: "📅", seconds: 6.5, demo: "book" },
    { title: "לא מפספסים", text: "התראות מעדכנות על הודעות, אישורים ושיעורי בית.", emoji: "🔔", seconds: 5.5, demo: "notifications" },
    { title: "שיעורי בית", text: "אחרי השיעור יש שיעורי בית, והתלמיד מסמן מה עשה ועד כמה זה היה קשה.", emoji: "📚", seconds: 6.5, demo: "homework" },
    { title: "ביקורת אמיתית", text: "משאירים ביקורת מפורטת, והמורה יכול להגיב.", emoji: "⭐", seconds: 6.5, demo: "reviews" },
    { title: "הכול בלוח אחד", text: "בלוח הבקרה רואים שיעורים, הוצאות והתקדמות, ולמורים גם הכנסות.", emoji: "📊", seconds: 6, demo: "dashboard" },
    { title: "סרטון משלהם", text: "ונותני השירות יוצרים לעצמם סרטון פרסומת, בלחיצת כפתור.", emoji: "🎬", seconds: 6, demo: "studio" },
    { title: "הכול במקום אחד", text: "התאמה, אמון ונוחות, הכול במקום אחד.", emoji: "✨", seconds: 4.5, montage: ["/ad/categories.png", "/ad/survey.png", "/ad/cards.png", "/ad/map.webp", "/ad/dashboard.png", "/ad/studio.png"] },
    { title: "הצטרפו אלינו", text: "הצטרפו עכשיו לאתר NearMe+", say: "הצטרפו עכשיו, לניר מי פלוס.", emoji: "🚀", seconds: 4 },
  ],
};
