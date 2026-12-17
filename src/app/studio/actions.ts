"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isGender } from "@/lib/gender";
import { getProvider } from "@/lib/providers";
import { buildScript, isTheme } from "@/lib/video";
import { videoBase } from "@/lib/videos";

export type StudioState = { error?: string; saved?: boolean };

// Saves the promo video. The script is rebuilt on the server from the provider's real profile.
export async function saveVideo(_prev: StudioState, formData: FormData): Promise<StudioState> {
  const user = await requireUser();
  if (user.role !== "provider") return { error: "רק נותני שירות יכולים ליצור סרטון" };
  const prompt = String(formData.get("prompt") ?? "").trim().slice(0, 800);
  const theme = String(formData.get("theme") ?? "violet");
  const voice = String(formData.get("voice") ?? "");
  if (prompt.length < 10) return { error: "כתבו לפחות משפט אחד על מה שתרצו שיופיע בסרטון" };
  if (!isTheme(theme)) return { error: "בחרו צבעים מהרשימה" };
  if (!isGender(voice)) return { error: "בחרו קול של גבר או של אישה" };

  try {
    const me = await getProvider(user.id);
    if (!me) return { error: "הפרופיל לא נמצא" };
    const script = buildScript({ ...videoBase(me, voice), prompt, theme, voice });
    await sql`
      insert into provider_videos (user_id, prompt, theme, script)
      values (${user.id}, ${prompt}, ${theme}, ${JSON.stringify(script)}::jsonb)
      on conflict (user_id) do update
        set prompt = excluded.prompt, theme = excluded.theme, script = excluded.script, updated_at = now()`;
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע. נסו שוב" };
  }
  revalidatePath(`/provider/${user.id}`);
  revalidatePath("/studio");
  return { saved: true };
}

export async function deleteVideo() {
  const user = await requireUser();
  await sql`delete from provider_videos where user_id = ${user.id}`;
  revalidatePath(`/provider/${user.id}`);
  revalidatePath("/studio");
}
