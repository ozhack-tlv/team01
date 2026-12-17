"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function sendMessage(otherId: number, formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !Number.isSafeInteger(otherId) || otherId === user.id) return;
  const body = String(formData.get("body") ?? "").trim().slice(0, 1000);
  if (!body) return;
  const exists = await sql`select 1 from users where id = ${otherId}`;
  if (!exists.length) return;
  await sql`insert into messages (sender_id, receiver_id, body) values (${user.id}, ${otherId}, ${body})`;
  revalidatePath(`/chat/${otherId}`);
  revalidatePath("/chat");
}
