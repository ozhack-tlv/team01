"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";

async function admin() {
  const user = await getCurrentUser();
  if (!user?.isAdmin) redirect("/home");
  return user;
}

const id = (fd: FormData, key: string) => Number(fd.get(key));

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/jobs");
  revalidatePath("/map");
}

export type TempPasswordState = { password?: string; error?: string };

// Gives the user a temporary password (shown once to the admin, who passes it on) and signs them out everywhere.
export async function resetPassword(_prev: TempPasswordState, fd: FormData): Promise<TempPasswordState> {
  await admin();
  const rid = id(fd, "resetId");
  if (!Number.isSafeInteger(rid)) return { error: "בקשה לא תקינה" };
  const rows = await sql`select user_id from password_resets where id = ${rid} and handled_at is null`;
  if (!rows[0]) return { error: "הבקשה כבר טופלה" };
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const password = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join("");
  await sql`update users set password_hash = ${await hashPassword(password)} where id = ${rows[0].user_id}`;
  await sql`delete from sessions where user_id = ${rows[0].user_id}`;
  await sql`update password_resets set handled_at = now() where id = ${rid}`;
  // No revalidatePath here: the page would drop this request and the password would vanish before it is read.
  return { password };
}

export async function dismissReset(fd: FormData) {
  await admin();
  const rid = id(fd, "resetId");
  if (!Number.isSafeInteger(rid)) return;
  await sql`update password_resets set handled_at = now() where id = ${rid}`;
  revalidatePath("/admin");
}

export async function setVerified(fd: FormData) {
  await admin();
  const uid = id(fd, "userId");
  if (!Number.isSafeInteger(uid)) return;
  await sql`update users set verified = ${fd.get("value") === "1"} where id = ${uid}`;
  refresh();
}

export async function setSuspended(fd: FormData) {
  const me = await admin();
  const uid = id(fd, "userId");
  if (!Number.isSafeInteger(uid) || uid === me.id) return;
  const on = fd.get("value") === "1";
  await sql`update users set suspended = ${on} where id = ${uid} and not is_admin`;
  if (on) await sql`delete from sessions where user_id = ${uid}`;
  refresh();
}

export async function clearReports(fd: FormData) {
  await admin();
  const uid = id(fd, "userId");
  if (!Number.isSafeInteger(uid)) return;
  await sql`delete from user_reports where reported_id = ${uid}`;
  refresh();
}

export async function closeJobAdmin(fd: FormData) {
  await admin();
  const jid = id(fd, "jobId");
  if (!Number.isSafeInteger(jid)) return;
  await sql`update jobs set status = 'closed' where id = ${jid}`;
  await sql`delete from job_reports where job_id = ${jid}`;
  refresh();
}

export async function clearJobReports(fd: FormData) {
  await admin();
  const jid = id(fd, "jobId");
  if (!Number.isSafeInteger(jid)) return;
  await sql`delete from job_reports where job_id = ${jid}`;
  refresh();
}
