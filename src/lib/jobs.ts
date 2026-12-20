import "server-only";
import { sql } from "@/lib/db";
import { BUSINESS_KIND, str, type Answers } from "@/lib/survey";

export type Business = {
  id: number;
  name: string;
  type: string;
  city: string;
  neighborhood: string;
  address: string;
  phone: string;
  bio: string;
  verified: boolean;
};

export type Job = {
  id: number;
  businessId: number;
  businessName: string;
  businessType: string;
  city: string;
  neighborhood: string;
  verified: boolean;
  title: string;
  description: string;
  minAge: number;
  pay: number;
  days: string;
  hours: string;
  openings: number;
  status: "open" | "closed";
  createdAt: string;
  applicants: number;
  newApplicants: number;
};

export type ApplicationStatus = "new" | "invited" | "hired" | "rejected";
export const applicationLabel: Record<ApplicationStatus, string> = {
  new: "נשלחה",
  invited: "הוזמנת לראיון",
  hired: "התקבלת!",
  rejected: "לא הפעם",
};

export type Applicant = {
  applicationId: number;
  userId: number;
  name: string;
  age: string;
  city: string;
  neighborhood: string;
  school: string;
  grade: string;
  message: string;
  status: ApplicationStatus;
  createdAt: string;
};

type Row = Record<string, unknown>;

function toBusiness(r: Row): Business {
  const a = (r.answers ?? {}) as Answers;
  return {
    id: Number(r.id),
    name: str(a, "bizName") || `${r.first_name} ${r.last_name}`,
    type: str(a, "bizType"),
    city: str(a, "city"),
    neighborhood: str(a, "neighborhood"),
    address: str(a, "address"),
    phone: str(a, "phone"),
    bio: str(a, "bio"),
    verified: Boolean(r.verified),
  };
}

export async function getBusiness(id: number): Promise<Business | null> {
  if (!Number.isSafeInteger(id)) return null;
  const rows = await sql`
    select u.id, u.first_name, u.last_name, u.verified, p.answers
    from users u join profiles p on p.user_id = u.id
    where u.id = ${id} and u.role = 'provider' and p.answers->>'kind' = ${BUSINESS_KIND}`;
  return rows[0] ? toBusiness(rows[0]) : null;
}

export async function isBusiness(id: number): Promise<boolean> {
  const rows = await sql`select 1 from profiles where user_id = ${id} and answers->>'kind' = ${BUSINESS_KIND}`;
  return rows.length > 0;
}

function toJob(r: Row): Job {
  const biz = toBusiness(r);
  return {
    id: Number(r.job_id),
    businessId: biz.id,
    businessName: biz.name,
    businessType: biz.type,
    city: biz.city,
    neighborhood: biz.neighborhood,
    verified: biz.verified,
    title: String(r.title),
    description: String(r.description),
    minAge: Number(r.min_age),
    pay: Number(r.hourly_pay),
    days: String(r.days),
    hours: String(r.hours),
    openings: Number(r.openings),
    status: r.status === "closed" ? "closed" : "open",
    createdAt: new Date(r.created_at as string).toISOString(),
    applicants: Number(r.applicants ?? 0),
    newApplicants: Number(r.new_applicants ?? 0),
  };
}

const jobSelect = sql`
  j.id as job_id, j.title, j.description, j.min_age, j.hourly_pay, j.days, j.hours, j.openings, j.status, j.created_at,
  u.id, u.first_name, u.last_name, u.verified, p.answers,
  (select count(*)::int from job_applications a where a.job_id = j.id) as applicants,
  (select count(*)::int from job_applications a where a.job_id = j.id and a.status = 'new') as new_applicants`;
void jobSelect;

export async function listOpenJobs(): Promise<Job[]> {
  const rows = await sql`
    select j.id as job_id, j.title, j.description, j.min_age, j.hourly_pay, j.days, j.hours, j.openings, j.status, j.created_at,
           u.id, u.first_name, u.last_name, u.verified, p.answers, 0 as applicants, 0 as new_applicants
    from jobs j join users u on u.id = j.business_id join profiles p on p.user_id = u.id
    where j.status = 'open' order by j.created_at desc limit 100`;
  return rows.map(toJob);
}

export async function getJob(id: number): Promise<Job | null> {
  if (!Number.isSafeInteger(id)) return null;
  const rows = await sql`
    select j.id as job_id, j.title, j.description, j.min_age, j.hourly_pay, j.days, j.hours, j.openings, j.status, j.created_at,
           u.id, u.first_name, u.last_name, u.verified, p.answers,
           (select count(*)::int from job_applications a where a.job_id = j.id) as applicants,
           (select count(*)::int from job_applications a where a.job_id = j.id and a.status = 'new') as new_applicants
    from jobs j join users u on u.id = j.business_id join profiles p on p.user_id = u.id
    where j.id = ${id}`;
  return rows[0] ? toJob(rows[0]) : null;
}

export async function jobsOf(businessId: number, onlyOpen = false): Promise<Job[]> {
  const rows = await sql`
    select j.id as job_id, j.title, j.description, j.min_age, j.hourly_pay, j.days, j.hours, j.openings, j.status, j.created_at,
           u.id, u.first_name, u.last_name, u.verified, p.answers,
           (select count(*)::int from job_applications a where a.job_id = j.id) as applicants,
           (select count(*)::int from job_applications a where a.job_id = j.id and a.status = 'new') as new_applicants
    from jobs j join users u on u.id = j.business_id join profiles p on p.user_id = u.id
    where j.business_id = ${businessId} and (${!onlyOpen} or j.status = 'open')
    order by j.status asc, j.created_at desc`;
  return rows.map(toJob);
}

export async function applicantsOf(jobId: number): Promise<Applicant[]> {
  const rows = await sql`
    select a.id, a.applicant_id, a.message, a.status, a.created_at, u.first_name, u.last_name, p.answers
    from job_applications a join users u on u.id = a.applicant_id left join profiles p on p.user_id = a.applicant_id
    where a.job_id = ${jobId} order by a.created_at desc`;
  return rows.map((r) => {
    const a = (r.answers ?? {}) as Answers;
    return {
      applicationId: Number(r.id),
      userId: Number(r.applicant_id),
      name: `${r.first_name} ${r.last_name}`,
      age: str(a, "age"),
      city: str(a, "city"),
      neighborhood: str(a, "neighborhood"),
      school: str(a, "school"),
      grade: str(a, "grade"),
      message: String(r.message),
      status: r.status as ApplicationStatus,
      createdAt: new Date(r.created_at as string).toISOString(),
    };
  });
}

export async function applicationsOf(userId: number): Promise<{ job: Job; status: ApplicationStatus }[]> {
  const rows = await sql`
    select j.id as job_id, j.title, j.description, j.min_age, j.hourly_pay, j.days, j.hours, j.openings, j.status, j.created_at,
           u.id, u.first_name, u.last_name, u.verified, p.answers, a.status as app_status
    from job_applications a join jobs j on j.id = a.job_id join users u on u.id = j.business_id join profiles p on p.user_id = u.id
    where a.applicant_id = ${userId} order by a.created_at desc limit 30`;
  return rows.map((r) => ({ job: toJob(r), status: r.app_status as ApplicationStatus }));
}

export async function applicationStatus(jobId: number, userId: number): Promise<ApplicationStatus | null> {
  const rows = await sql`select status from job_applications where job_id = ${jobId} and applicant_id = ${userId}`;
  return rows[0] ? (rows[0].status as ApplicationStatus) : null;
}

export type BizReview = { id: number; name: string; rating: number; fairPay: boolean; comment: string; createdAt: string };

export async function businessReviews(businessId: number): Promise<{ list: BizReview[]; avg: number }> {
  const rows = await sql`
    select r.id, r.rating, r.fair_pay, r.comment, r.created_at, u.first_name
    from business_reviews r join users u on u.id = r.reviewer_id
    where r.business_id = ${businessId} order by r.created_at desc limit 30`;
  const list = rows.map((r) => ({
    id: Number(r.id),
    name: String(r.first_name),
    rating: Number(r.rating),
    fairPay: Boolean(r.fair_pay),
    comment: String(r.comment ?? ""),
    createdAt: new Date(r.created_at as string).toISOString(),
  }));
  const avg = list.length ? list.reduce((n, r) => n + r.rating, 0) / list.length : 0;
  return { list, avg };
}

// Only someone who was hired by this business, and has not reviewed it yet, may write a review.
export async function canReviewBusiness(userId: number, businessId: number): Promise<"yes" | "done" | "no"> {
  const hired = await sql`
    select 1 from job_applications a join jobs j on j.id = a.job_id
    where a.applicant_id = ${userId} and j.business_id = ${businessId} and a.status = 'hired' limit 1`;
  if (!hired.length) return "no";
  const done = await sql`select 1 from business_reviews where business_id = ${businessId} and reviewer_id = ${userId}`;
  return done.length ? "done" : "yes";
}

// Open jobs a teen of this age may see, grouped per business, for the map.
export async function openJobsByBusiness(age: number): Promise<{ business: Business; count: number; maxPay: number; minAge: number }[]> {
  const rows = await sql`
    select u.id, u.first_name, u.last_name, u.verified, p.answers, count(*)::int as n, max(j.hourly_pay) as max_pay, min(j.min_age) as min_age
    from jobs j join users u on u.id = j.business_id join profiles p on p.user_id = u.id
    where j.status = 'open' and j.min_age <= ${age}
    group by u.id, u.first_name, u.last_name, u.verified, p.answers`;
  return rows.map((r) => ({ business: toBusiness(r), count: Number(r.n), maxPay: Number(r.max_pay), minAge: Number(r.min_age) }));
}
