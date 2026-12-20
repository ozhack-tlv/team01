"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { businessVisible, canReviewBusiness, getBusiness, getJob, jobsOf } from "@/lib/jobs";
import { getAnswers } from "@/lib/providers";
import { isTheme } from "@/lib/video";
import { buildBusinessScript } from "@/lib/videos";
import { isGender } from "@/lib/gender";
import { str } from "@/lib/survey";
import { EXTRA_OVER_MINIMUM, legalMinimum, minimumPayFor } from "@/lib/wage";

export type JobState = { error?: string; ok?: boolean; values?: Record<string, string> };

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").trim());

export async function createJob(_prev: JobState, fd: FormData): Promise<JobState> {
  const user = await requireUser();
  if (user.role !== "provider" || !(await getBusiness(user.id))) return { error: "רק עסקים יכולים לפרסם משרות" };
  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const days = String(fd.get("days") ?? "").trim();
  const hours = String(fd.get("hours") ?? "").trim();
  const minAge = num(fd.get("minAge"));
  const pay = num(fd.get("pay"));
  const openings = num(fd.get("openings")) || 1;
  const fail = (error: string): JobState => ({ error, values: { title, description, days, hours, openings: String(openings) } });
  if (title.length < 2 || title.length > 80) return fail("כתבו שם למשרה (2 עד 80 תווים)");
  if (!Number.isInteger(minAge) || minAge < 14 || minAge > 99) return fail("גיל מינימום: מספר שלם בין 14 ל-99");
  if (!Number.isInteger(pay) || pay > 500) return fail("שכר לשעה: מספר שלם עד 500 ₪");
  if (pay < minimumPayFor(minAge)) return fail(`לגיל ${minAge} ומעלה השכר המינימלי באתר הוא ₪${minimumPayFor(minAge)} לשעה (שכר מינימום חוקי ₪${legalMinimum(minAge)} + ${EXTRA_OVER_MINIMUM})`);
  if (!Number.isInteger(openings) || openings < 1 || openings > 50) return fail("מספר משרות: בין 1 ל-50");
  if (days.length > 120 || hours.length > 60 || description.length > 1000) return fail("אחד השדות ארוך מדי");
  const rows = await sql`
    insert into jobs (business_id, title, description, min_age, hourly_pay, days, hours, openings)
    values (${user.id}, ${title}, ${description}, ${minAge}, ${pay}, ${days}, ${hours}, ${openings}) returning id`;
  revalidatePath("/jobs");
  revalidatePath("/jobs/mine");
  redirect(`/jobs/${rows[0].id}`);
}

export async function setJobStatus(fd: FormData) {
  const user = await requireUser();
  const id = num(fd.get("id"));
  const status = fd.get("status") === "closed" ? "closed" : "open";
  if (!Number.isSafeInteger(id)) return;
  await sql`update jobs set status = ${status} where id = ${id} and business_id = ${user.id}`;
  revalidatePath("/jobs");
  revalidatePath("/jobs/mine");
  revalidatePath(`/jobs/${id}`);
}

export async function applyToJob(_prev: JobState, fd: FormData): Promise<JobState> {
  const user = await requireUser();
  if (user.role !== "customer") return { error: "רק לקוחות יכולים להגיש מועמדות" };
  const id = num(fd.get("id"));
  const job = await getJob(id);
  if (!job || job.status !== "open" || !(await businessVisible(job.businessId))) return { error: "המשרה כבר לא פתוחה" };
  const age = Number(str(await getAnswers(user.id), "age"));
  if (!age || age < job.minAge) return { error: `המשרה מיועדת לגיל ${job.minAge} ומעלה` };
  if (age < 18 && fd.get("consent") !== "on") return { error: "מתחת לגיל 18 צריך לאשר שההורים יודעים ומסכימים" };
  const message = String(fd.get("message") ?? "").trim().slice(0, 500);
  const done = await sql`
    insert into job_applications (job_id, applicant_id, message) values (${id}, ${user.id}, ${message})
    on conflict (job_id, applicant_id) do nothing returning id`;
  if (!done.length) return { error: "כבר הגשתם מועמדות למשרה הזו" };
  revalidatePath(`/jobs/${id}`);
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${id}/applicants`);
  return { ok: true };
}

export async function setApplicationStatus(fd: FormData) {
  const user = await requireUser();
  const id = num(fd.get("applicationId"));
  const status = String(fd.get("status") ?? "");
  if (!Number.isSafeInteger(id) || !["invited", "hired", "rejected"].includes(status)) return;
  const rows = await sql`
    update job_applications a set status = ${status}, updated_at = now()
    from jobs j where a.id = ${id} and j.id = a.job_id and j.business_id = ${user.id} returning a.job_id`;
  if (rows[0]) {
    revalidatePath(`/jobs/${rows[0].job_id}/applicants`);
    revalidatePath("/jobs");
  }
}

export async function reportJob(fd: FormData) {
  const user = await requireUser();
  const id = num(fd.get("id"));
  if (!Number.isSafeInteger(id)) return;
  await sql`insert into job_reports (job_id, reporter_id) values (${id}, ${user.id}) on conflict do nothing`;
  revalidatePath(`/jobs/${id}`);
}

// Promo video of a business: built on the server from the real business data and its open jobs.
export async function saveBusinessVideo(_prev: JobState, fd: FormData): Promise<JobState> {
  const user = await requireUser();
  const biz = user.role === "provider" ? await getBusiness(user.id) : null;
  if (!biz) return { error: "רק עסקים יכולים ליצור סרטון" };
  const note = String(fd.get("prompt") ?? "").trim().slice(0, 300);
  const theme = String(fd.get("theme") ?? "neon");
  const voice = String(fd.get("voice") ?? "");
  if (!isTheme(theme)) return { error: "בחרו צבעים מהרשימה" };
  if (!isGender(voice)) return { error: "בחרו קול של גבר או של אישה" };
  const jobs = await jobsOf(user.id, true);
  const script = buildBusinessScript(biz, jobs.filter((j) => j.status === "open"), note, theme, voice);
  await sql`
    insert into provider_videos (user_id, prompt, theme, script)
    values (${user.id}, ${note || "business video"}, ${theme}, ${JSON.stringify(script)}::jsonb)
    on conflict (user_id) do update
      set prompt = excluded.prompt, theme = excluded.theme, script = excluded.script, updated_at = now()`;
  revalidatePath(`/jobs/b/${user.id}`);
  revalidatePath("/studio");
  return { ok: true };
}

export async function deleteBusinessVideo() {
  const user = await requireUser();
  await sql`delete from provider_videos where user_id = ${user.id}`;
  revalidatePath(`/jobs/b/${user.id}`);
  revalidatePath("/studio");
}

export async function reviewBusiness(fd: FormData) {
  const user = await requireUser();
  const businessId = num(fd.get("businessId"));
  const rating = num(fd.get("rating"));
  if (!Number.isSafeInteger(businessId) || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
  if ((await canReviewBusiness(user.id, businessId)) !== "yes") return;
  const comment = String(fd.get("comment") ?? "").trim().slice(0, 600);
  const fairPay = fd.get("fairPay") === "on";
  await sql`
    insert into business_reviews (business_id, reviewer_id, rating, fair_pay, comment)
    values (${businessId}, ${user.id}, ${rating}, ${fairPay}, ${comment}) on conflict do nothing`;
  revalidatePath(`/jobs/b/${businessId}`);
}
