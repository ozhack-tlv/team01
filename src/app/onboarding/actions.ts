"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

// Saves the onboarding survey answers for the signed-in user.
export async function saveSurvey(answersJson: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");

  let raw: unknown;
  try {
    raw = JSON.parse(answersJson);
  } catch {
    throw new Error("Bad answers");
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error("Bad answers");

  // Keep only short strings / lists of short strings, and cap the number of keys.
  const answers: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(raw).slice(0, 80)) {
    if (typeof value === "string") answers[key.slice(0, 60)] = value.slice(0, 1000);
    else if (Array.isArray(value)) {
      answers[key.slice(0, 60)] = value.filter((v): v is string => typeof v === "string").slice(0, 30).map((v) => v.slice(0, 100));
    }
  }

  await sql`
    insert into profiles (user_id, answers)
    values (${user.id}, ${JSON.stringify(answers)}::jsonb)
    on conflict (user_id) do update set answers = excluded.answers, completed_at = now()`;
  // Customers land on their matches (with all the filters); providers on the home page.
  if (user.role === "provider" && answers.kind === "עסק שמחפש עובדים") redirect("/jobs/mine");
  redirect(user.role === "customer" && Array.isArray(answers.categories) && answers.categories.length ? "/search?me=1" : "/home");
}
