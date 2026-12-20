"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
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
