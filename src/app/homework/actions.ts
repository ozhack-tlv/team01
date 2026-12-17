"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export type HwState = { error?: string; ok?: boolean };

export async function assignHomework(_prev: HwState, formData: FormData): Promise<HwState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "provider") return { error: "רק נותני שירות יכולים לתת שיעורי בית" };
  const studentId = Number(formData.get("student"));
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const details = String(formData.get("details") ?? "").trim().slice(0, 1000);
  const due = String(formData.get("due") ?? "");
  if (!title) return { error: "כתבו כותרת למשימה" };
  if (!Number.isSafeInteger(studentId)) return { error: "בחרו תלמיד" };
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) return { error: "תאריך לא תקין" };
  const allowed = await sql`
    select 1 from bookings where provider_id = ${user.id} and customer_id = ${studentId} and status in ('accepted', 'completed') limit 1`;
  if (!allowed.length) return { error: "אפשר לתת שיעורי בית רק לתלמיד שיש לו שיעור מאושר אצלכם" };
  await sql`
    insert into homework (provider_id, student_id, title, details, due_date)
    values (${user.id}, ${studentId}, ${title}, ${details}, ${due || null})`;
  revalidatePath("/homework");
  return { ok: true };
}

export async function completeHomework(id: number, _prev: HwState, formData: FormData): Promise<HwState> {
  const user = await getCurrentUser();
  if (!user) return { error: "צריך להתחבר" };
  const difficulty = Number(formData.get("difficulty"));
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) return { error: "בחרו כמה היה קשה (1 עד 5)" };
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  await sql`
    update homework set done_at = now(), difficulty = ${difficulty}, student_note = ${note || null}
    where id = ${id} and student_id = ${user.id} and done_at is null`;
  revalidatePath("/homework");
  return { ok: true };
}

export async function deleteHomework(id: number) {
  const user = await getCurrentUser();
  if (!user) return;
  await sql`delete from homework where id = ${id} and provider_id = ${user.id}`;
  revalidatePath("/homework");
}
