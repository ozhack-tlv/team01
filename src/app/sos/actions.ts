"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getAnswers } from "@/lib/providers";
import { getSos, sayAvailable } from "@/lib/sos";
import { categoryById, str } from "@/lib/survey";

export type SosState = { error?: string };

export async function createSos(_prev: SosState, fd: FormData): Promise<SosState> {
  const user = await requireUser();
  if (user.role !== "customer") return { error: "רק לקוחות יכולים לבקש עזרה" };
  const category = String(fd.get("category") ?? "");
  if (!categoryById(category)) return { error: "בחרו תחום" };
  const details = String(fd.get("details") ?? "").trim().slice(0, 500);
  const me = await getAnswers(user.id);
  const open = await sql`select 1 from sos_requests where customer_id = ${user.id} and status = 'open' and created_at > now() - interval '10 minutes'`;
  if (open.length >= 1) return { error: "יש לכם כבר בקשה פתוחה. אפשר לסגור אותה ולפתוח חדשה." };
  const rows = await sql`
    insert into sos_requests (customer_id, category, details, city, neighborhood)
    values (${user.id}, ${category}, ${details}, ${str(me, "city")}, ${str(me, "neighborhood")}) returning id`;
  redirect(`/sos/${rows[0].id}`);
}

export async function closeSos(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  if (!Number.isSafeInteger(id)) return;
  await sql`update sos_requests set status = 'closed' where id = ${id} and customer_id = ${user.id}`;
  revalidatePath(`/sos/${id}`);
  revalidatePath("/sos");
}

export async function respondSos(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const s = await getSos(id);
  if (user.role !== "provider" || !s || s.status !== "open" || s.expired) return;
  // Only a provider of the requested field may answer.
  if (str(await getAnswers(user.id), "profession") !== s.category) return;
  const done = await sql`insert into sos_responses (request_id, provider_id) values (${id}, ${user.id}) on conflict do nothing returning id`;
  if (done.length) await sayAvailable(user.id, s.customerId, user.firstName);
  revalidatePath(`/sos/${id}`);
}
