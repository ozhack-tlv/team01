"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

// Any user can report another user (a teacher, a business or a customer).
export async function reportUser(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("userId"));
  if (!Number.isSafeInteger(id) || id === user.id) return;
  const text = String(fd.get("reason") ?? "").trim();
  const reason = [String(fd.get("source") ?? "").trim().slice(0, 40), text].filter(Boolean).join(": ").slice(0, 300);
  await sql`insert into user_reports (reported_id, reporter_id, reason) values (${id}, ${user.id}, ${reason}) on conflict do nothing`;
  revalidatePath(`/jobs/b/${id}`);
  revalidatePath(`/chat/${id}`);
  revalidatePath("/jobs");
}
