"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

// Any user can report another user (for example a business that behaves suspiciously).
export async function reportUser(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("userId"));
  if (!Number.isSafeInteger(id) || id === user.id) return;
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 300);
  await sql`insert into user_reports (reported_id, reporter_id, reason) values (${id}, ${user.id}, ${reason}) on conflict do nothing`;
  revalidatePath(`/jobs/b/${id}`);
  revalidatePath(`/chat/${id}`);
  revalidatePath("/jobs");
}
