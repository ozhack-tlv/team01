"use server";

import { sql } from "@/lib/db";

export type ResetState = { sent?: boolean; error?: string };

// The answer is always the same, so nobody can use this form to find out which accounts exist.
export async function requestReset(_prev: ResetState, fd: FormData): Promise<ResetState> {
  const login = String(fd.get("login") ?? "").trim().toLowerCase().slice(0, 120);
  if (!login) return { error: "כתבו שם משתמש או אימייל" };
  try {
    const rows = await sql`select id from users where (lower(email) = ${login} or lower(username) = ${login}) and not suspended limit 1`;
    if (rows[0]) {
      const open = await sql`select 1 from password_resets where user_id = ${rows[0].id} and handled_at is null`;
      if (!open.length) await sql`insert into password_resets (user_id) values (${rows[0].id})`;
    }
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע. נסו שוב" };
  }
  return { sent: true };
}
