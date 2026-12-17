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
