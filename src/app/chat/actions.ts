"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { botReply } from "@/lib/bot";
import { sql } from "@/lib/db";
import { mayContact } from "@/lib/jobs";
import type { Answers } from "@/lib/survey";

export async function sendMessage(otherId: number, formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !Number.isSafeInteger(otherId) || otherId === user.id) return;
  const body = String(formData.get("body") ?? "").trim().slice(0, 1000);
  if (!body) return;
  const other = await sql`
    select u.first_name, u.gender, u.is_demo, u.role, p.answers from users u left join profiles p on p.user_id = u.id where u.id = ${otherId} and not u.suspended`;
  if (!other.length) return;
  // Providers (teachers) can not message each other, only customers and providers talk.
  if (user.role === "provider" && other[0].role === "provider") return;
  if (user.role === "customer" && other[0].role === "customer") return;
  if (user.role === "provider" && !(await mayContact(user.id, otherId))) return;
  await sql`insert into messages (sender_id, receiver_id, body) values (${user.id}, ${otherId}, ${body})`;
  // Demo providers answer automatically, based on what was written.
  const o = other[0];
  if (o.is_demo && o.role === "provider") {
    const reply = botReply(body, String(o.first_name), (o.answers ?? {}) as Answers, o.gender === "male" || o.gender === "female" ? o.gender : null);
    await sql`insert into messages (sender_id, receiver_id, body, created_at) values (${otherId}, ${user.id}, ${reply}, now() + interval '1 second')`;
  }
  revalidatePath(`/chat/${otherId}`);
  revalidatePath("/chat");
}
