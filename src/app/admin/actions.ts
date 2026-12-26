"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { createSession, getCurrentUser, hashPassword } from "@/lib/auth";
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

// ---- Presentation accounts: a student, a teacher and a business, ready for the demo ----
// They are recognized by the name AND the @show.invalid address (sign-up refuses both),
// so a real user can never be deleted here.
export type ShowState = { accounts?: { username: string; password: string; label: string }[]; error?: string };

function tempPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join("");
}

export async function prepareShow(): Promise<ShowState> {
  await admin();
  await sql`delete from users where username like 'show\\_%' and email = username || '@show.invalid' and not is_demo`;
  const BIZ = "עסק שמחפש עובדים";
  const specs = [
    { u: "show_student", label: "תלמידה (לקוחה)", first: "נועה", last: "כהן", role: "customer", gender: "female", a: { age: "16", city: "תל אביב", neighborhood: "נווה צדק", phone: "050-1111111", school: "עמוס עוז", grade: "י׳", categories: ["music", "tech"], mode: "שניהם" } },
    { u: "show_teacher", label: "מורה (נותן שירות)", first: "יובל", last: "לוי", role: "provider", gender: "male", a: { kind: "נותן שירות (מורה, מאמן ועוד)", age: "27", city: "תל אביב", neighborhood: "נווה צדק", phone: "050-2222222", profession: "music", experience: "5 שנים", bio: "מורה לגיטרה בסבלנות ובכיף. כל שיעור מתחיל משיר שאוהבים.", languages: ["עברית", "אנגלית"], price: "90", mode: "שניהם", days: ["ראשון", "שלישי", "חמישי"], hours: "אחר הצהריים" } },
    { u: "show_business", label: "עסק שמחפש עובדים", first: "מאפיית", last: "הבוקר", role: "provider", gender: "female", verified: true, a: { kind: BIZ, bizName: "מאפיית הבוקר", bizType: "קפה / מסעדה", city: "תל אביב", neighborhood: "נווה צדק", address: "שבזי 20", phone: "03-5559999", bio: "מאפייה שכונתית עם צוות צעיר. מחפשים נערים ונערות אחראים לעבודה אחרי הלימודים." } },
  ] as const;
  const out: NonNullable<ShowState["accounts"]> = [];
  const ids: Record<string, number> = {};
  for (const s of specs) {
    const password = tempPassword();
    const rows = await sql`
      insert into users (first_name, last_name, username, email, password_hash, role, gender, verified, terms_accepted_at)
      values (${s.first}, ${s.last}, ${s.u}, ${s.u + "@show.invalid"}, ${await hashPassword(password)}, ${s.role}, ${s.gender}, ${"verified" in s}, now()) returning id`;
    await sql`insert into profiles (user_id, answers) values (${rows[0].id}, ${JSON.stringify(s.a)}::jsonb)`;
    if (s.u === "show_business") {
      await sql`insert into jobs (business_id, title, description, min_age, hourly_pay, days, hours, openings) values
        (${rows[0].id}, 'עוזר/ת אופה', 'הכנות בבוקר, סידור הדלפק ושירות ללקוחות. לא צריך ניסיון.', 16, 38, 'א׳-ה׳', '15:00-20:00', 2),
        (${rows[0].id}, 'קופאי/ת סופי שבוע', 'עבודה בקופה בימי שישי ושבת.', 17, 40, 'שישי-שבת', '08:00-14:00', 1)`;
    }
    ids[s.u] = Number(rows[0].id);
    out.push({ username: s.u, password, label: s.label });
  }
  // Demo content so every screen of the presentation has something to show.
  const student = ids.show_student;
  const teacher = ids.show_teacher;
  const firstJob = await sql`select id from jobs where business_id = ${ids.show_business} order by id limit 1`;
  if (firstJob[0]) {
    await sql`insert into job_applications (job_id, applicant_id, message) values (${firstJob[0].id}, ${student}, 'היי! אני בת 16 מנווה צדק, אחראית ויכולה להתחיל מיד אחרי הלימודים.')`;
  }
  const sos = await sql`insert into sos_requests (customer_id, category, details, city, neighborhood) values (${student}, 'music', 'צריכה מורה לגיטרה לשיעור דחוף לפני מבחן הופעה מחר', 'תל אביב', 'נווה צדק') returning id`;
  await sql`insert into sos_responses (request_id, provider_id) values (${sos[0].id}, ${teacher})`;
  const track = await sql`insert into learning_tracks (user_id, category, goal, weeks, lessons_per_week) values (${student}, 'music', 'לנגן גיטרה בהופעה של סוף השנה', 6, 2) returning id`;
  const steps = ["לימוד אקורדים בסיסיים", "מעבר חלק בין אקורדים", "קצב ונגינה לשיר שלם", "חזרות לקראת ההופעה"];
  for (let i = 0; i < steps.length; i++) {
    await sql`insert into learning_steps (track_id, position, week, title, done_at) values (${track[0].id}, ${i + 1}, ${i + 1}, ${steps[i]}, ${i < 2 ? new Date().toISOString() : null})`;
  }
  revalidatePath("/admin");
  revalidatePath("/jobs");
  revalidatePath("/sos");
  revalidatePath("/learn");
  return { accounts: out };
}

export async function deleteShow() {
  await admin();
  await sql`delete from users where username like 'show\\_%' and email = username || '@show.invalid' and not is_demo`;
  revalidatePath("/admin");
  revalidatePath("/jobs");
}

// Signs the admin's browser in as a presentation account (and keeps the admin account in the switch menu).
export async function loginAsShow(fd: FormData) {
  await admin();
  const username = String(fd.get("username") ?? "");
  const rows = await sql`select id from users where username = ${username} and username like 'show\\_%' and email = username || '@show.invalid' and not is_demo`;
  if (!rows[0]) return;
  await createSession(Number(rows[0].id));
  redirect("/home");
}
