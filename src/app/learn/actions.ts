"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { buildPlan, learningCategories } from "@/lib/learning";

export type LearnState = { error?: string };

export async function createTrack(_prev: LearnState, fd: FormData): Promise<LearnState> {
  const user = await requireUser();
  if (user.role !== "customer") return { error: "מסלולי למידה הם ללקוחות" };
  const category = String(fd.get("category") ?? "");
  const goal = String(fd.get("goal") ?? "").trim();
  const weeks = Number(fd.get("weeks"));
  const perWeek = Number(fd.get("perWeek"));
  if (!(learningCategories as readonly string[]).includes(category)) return { error: "בחרו תחום" };
  if (goal.length < 2 || goal.length > 120) return { error: "כתבו מטרה קצרה (לפחות 2 תווים)" };
  if (!Number.isInteger(weeks) || weeks < 2 || weeks > 12) return { error: "מספר שבועות: בין 2 ל-12" };
  if (!Number.isInteger(perWeek) || perWeek < 1 || perWeek > 5) return { error: "שיעורים בשבוע: בין 1 ל-5" };
  const count = await sql`select count(*)::int as n from learning_tracks where user_id = ${user.id}`;
  if (Number(count[0].n) >= 5) return { error: "אפשר עד 5 מסלולים. מחקו מסלול ישן כדי להוסיף חדש." };
  const rows = await sql`insert into learning_tracks (user_id, category, goal, weeks, lessons_per_week) values (${user.id}, ${category}, ${goal}, ${weeks}, ${perWeek}) returning id`;
  const id = rows[0].id;
  const plan = buildPlan(category, goal, weeks, perWeek);
  for (const [i, s] of plan.entries()) {
    await sql`insert into learning_steps (track_id, position, week, title) values (${id}, ${i}, ${s.week}, ${s.title})`;
  }
  redirect(`/learn/${id}`);
}

export async function toggleStep(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("stepId"));
  if (!Number.isSafeInteger(id)) return;
  const rows = await sql`
    update learning_steps s set done_at = case when s.done_at is null then now() else null end
    from learning_tracks t where s.id = ${id} and t.id = s.track_id and t.user_id = ${user.id} returning s.track_id`;
  if (rows[0]) revalidatePath(`/learn/${rows[0].track_id}`);
}

export async function deleteTrack(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  if (!Number.isSafeInteger(id)) return;
  await sql`delete from learning_tracks where id = ${id} and user_id = ${user.id}`;
  redirect("/learn");
}
