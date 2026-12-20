import "server-only";
import { sql } from "@/lib/db";
import { roleTitle } from "@/lib/gender";
import type { Provider } from "@/lib/providers";
import { categoryById, list, providerQuestions, str } from "@/lib/survey";
import { isTheme, sanitizeScript, type ThemeKey, type VideoInput, type VideoScript } from "@/lib/video";

export type SavedVideo = { prompt: string; theme: ThemeKey; script: VideoScript };

export async function getVideo(userId: number): Promise<SavedVideo | null> {
  const rows = await sql`select prompt, theme, script from provider_videos where user_id = ${userId}`;
  const r = rows[0];
  if (!r || !isTheme(String(r.theme))) return null;
  const script = sanitizeScript(r.script);
  return script ? { prompt: String(r.prompt), theme: r.theme as ThemeKey, script } : null;
}

// What the video should say about a provider, taken from their saved profile.
// `voice` is the narrator's gender; the wording follows the provider's own gender when known.
export function videoBase(p: Provider, voice: "male" | "female"): Omit<VideoInput, "prompt" | "theme" | "voice"> {
  const profession = str(p.a, "profession");
  const cat = categoryById(profession);
  // The first "what do you teach/offer" list (subjects, sports, instruments...).
  const firstList = providerQuestions(profession).find((q) => q.type === "multi");
  const highlights = firstList ? list(p.a, `${profession}.${firstList.id}`) : [];
  return {
    firstName: p.firstName,
    professionTitle: roleTitle(profession, p.gender ?? voice),
    emoji: cat?.emoji ?? "✨",
    city: str(p.a, "city"),
    price: str(p.a, "price"),
    mode: str(p.a, "mode"),
    highlights,
  };
}

// Promo video of a business that is hiring: built from its real details and open jobs.
export function buildBusinessScript(
  b: { name: string; type: string; city: string },
  jobs: { title: string; pay: number; minAge: number }[],
  note: string,
  theme: ThemeKey,
  voice: "male" | "female",
): VideoScript {
  const scenes: VideoScript["scenes"] = [];
  const add = (title: string, text: string, emoji: string, big?: string) =>
    scenes.push({ title, text, emoji, seconds: Math.round(Math.max(2.8, text.split(/\s+/).length * 0.5 + 1.2) * 10) / 10, ...(big ? { big } : {}) });
  add("מחפשים עובדים!", `${b.name}${b.city ? ` ב${b.city}` : ""} מחפשים עובדים חדשים.`, "💼");
  if (b.type) add("מי אנחנו", `${b.type}${b.city ? ` ב${b.city}` : ""}. מקום טוב להתחיל בו לעבוד.`, "🏪");
  for (const j of jobs.slice(0, 3)) {
    add(j.title.slice(0, 40), `${j.title}: ${j.pay > 0 ? `${j.pay} שקלים לשעה` : "שכר לפי הסכמה"}, מגיל ${j.minAge}.`, "💰", j.pay > 0 ? `₪${j.pay}` : undefined);
  }
  const sentences = note.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 2).slice(0, 2);
  for (const s of sentences) add("עוד משהו", s.slice(0, 140), "⭐");
  add("מחכים לכם!", "הגישו מועמדות עכשיו ב-NearMe פלוס.", "🚀");
  return { name: b.name, profession: "עסק שמחפש עובדים", theme, voice, scenes, intro: "logo", cta: "להגשת מועמדות ←" };
}
