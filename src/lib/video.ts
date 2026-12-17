// Builds the script of a provider's promo video. Pure functions, used on the server (saving)
// and in the browser (live preview).
import type { Gender } from "@/lib/gender";

export const themes = {
  violet: { label: "סגול", from: "#4f46e5", via: "#7c3aed", to: "#c026d3", accent: "#fde68a" },
  ocean: { label: "ים", from: "#0284c7", via: "#4f46e5", to: "#7c3aed", accent: "#a5f3fc" },
  sunset: { label: "שקיעה", from: "#f59e0b", via: "#ef4444", to: "#be185d", accent: "#fef08a" },
  forest: { label: "יער", from: "#059669", via: "#0891b2", to: "#4f46e5", accent: "#bbf7d0" },
} as const;

export type ThemeKey = keyof typeof themes;
export const isTheme = (t: string): t is ThemeKey => t in themes;

export type Scene = { title: string; text: string; emoji: string; seconds: number; big?: string; say?: string; shot?: string; montage?: string[] };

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
    { title: "ברוכים הבאים", text: "שלום, וברוכים הבאים ל-NearMe+.", say: "שלום, וברוכים הבאים, לניר מי פלוס.", emoji: "📍", seconds: 4 },
    { title: "מה זה?", text: "כאן מוצאים מורים, מאמנים, בייביסיטרים וצלמים, הכול במקום אחד.", emoji: "🧩", seconds: 6, shot: "/ad/categories.png" },
    { title: "נרשמים בדקה", text: "נרשמים, עונים על כמה שאלות קצרות, ומקבלים התאמה אישית.", emoji: "📝", seconds: 6, shot: "/ad/survey.png" },
    { title: "מחפשים ומסננים", text: "מחפשים לפי תחום, מחיר ומרחק, ורואים לכל נותן שירות אחוז התאמה.", emoji: "🔍", seconds: 6, shot: "/ad/cards.png" },
    { title: "רואים במפה", text: "במפה רואים מי קרוב אליכם, כמה זה עולה, וכמה כוכבים יש לו.", emoji: "🗺️", seconds: 6, shot: "/ad/map.webp" },
    { title: "קובעים ומשוחחים", text: "קובעים שיעור בלחיצה אחת, ואפשר גם לשלוח הודעה בצ׳אט.", emoji: "💬", seconds: 6 },
    { title: "לוח בקרה", text: "בלוח הבקרה רואים את השיעורים, את ההוצאות ואת ההתקדמות.", emoji: "📊", seconds: 6, shot: "/ad/dashboard.png" },
    { title: "שיעורי בית", text: "המורה נותן שיעורי בית, והתלמיד מסמן מה עשה, וכמה היה קשה.", emoji: "📚", seconds: 6 },
    { title: "אפשר לסמוך", text: "יש ציון אמון, ביקורות אמיתיות ותג אימות לכל נותן שירות.", emoji: "🛡️", seconds: 6 },
    { title: "סרטון משלהם", text: "ונותני השירות יוצרים לעצמם סרטון פרסומת, בלחיצת כפתור.", emoji: "🎬", seconds: 6, shot: "/ad/studio.png" },
    { title: "הכול במקום אחד", text: "וזה רק חלק קטן ממה שיש כאן.", emoji: "✨", seconds: 5, montage: ["/ad/categories.png", "/ad/survey.png", "/ad/cards.png", "/ad/map.webp", "/ad/dashboard.png", "/ad/studio.png"] },
    { title: "הצטרפו אלינו", text: "הצטרפו עכשיו ל-NearMe+.", say: "הצטרפו עכשיו, לניר מי פלוס.", emoji: "🚀", seconds: 4 },
  ],
};
