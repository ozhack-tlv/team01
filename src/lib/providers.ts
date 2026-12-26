import "server-only";
import { sql } from "@/lib/db";
import type { Gender } from "@/lib/gender";
import { providerQuestions, type Answers } from "@/lib/survey";
import { computeTrust, type Trust } from "@/lib/trust";

export type Provider = {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  createdAt: string;
  avatarId: number | null;
  lastSeen: string | null;
  isDemo: boolean;
  a: Answers;
  gender: Gender | null;
  verified: boolean;
  avgRating: number;
  reviewCount: number;
  completedJobs: number;
  trust: Trust;
};

export type Review = {
  id: number;
  reviewerName: string;
  rating: number;
  comment: string;
  recommend: boolean;
  professionalism: number | null;
  communication: number | null;
  price: number | null;
  punctuality: number | null;
  reply: string | null;
  createdAt: string;
};

type Row = Record<string, unknown>;

const BASIC_KEYS = ["age", "city", "neighborhood", "workArea", "phone", "profession", "experience", "bio", "languages", "price", "mode", "days", "hours"];

function completion(a: Answers): number {
  const profession = typeof a.profession === "string" ? a.profession : "";
  const keys = [...BASIC_KEYS, ...providerQuestions(profession).map((q) => `${profession}.${q.id}`)];
  const filled = keys.filter((k) => {
    const v = a[k];
    return Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim());
  });
  return filled.length / keys.length;
}

function toProvider(r: Row): Provider {
  const a = (r.answers ?? {}) as Answers;
  const reviewCount = Number(r.review_count);
  const avgRating = Number(r.avg_rating);
  // Seeded or imported reviews count as completed jobs too.
  const completedJobs = Math.max(Number(r.completed_jobs), reviewCount);
  const verified = Boolean(r.verified);
  return {
    id: Number(r.id),
    firstName: String(r.first_name),
    lastName: String(r.last_name),
    username: String(r.username),
    createdAt: new Date(r.created_at as string).toISOString(),
    avatarId: r.avatar_file_id ? Number(r.avatar_file_id) : null,
    lastSeen: r.last_seen_at ? new Date(r.last_seen_at as string).toISOString() : null,
    isDemo: Boolean(r.is_demo),
    a,
    gender: r.gender === "male" || r.gender === "female" ? r.gender : null,
    verified,
    avgRating,
    reviewCount,
    completedJobs,
    trust: computeTrust({
      completedJobs,
      avgRating,
      reviewCount,
      answeredRequests: Number(r.answered_requests),
      totalRequests: Number(r.total_requests),
      verified,
      completion: completion(a),
    }),
  };
}

// All providers who finished onboarding (small scale: filtering is done in the page).
export async function listProviders(): Promise<Provider[]> {
  const rows = await sql`
    select u.id, u.first_name, u.last_name, u.username, u.created_at, u.verified, u.gender, u.avatar_file_id, u.last_seen_at, u.is_demo, p.answers,
           coalesce(r.avg_rating, 0) as avg_rating, coalesce(r.review_count, 0) as review_count,
           coalesce(b.completed_jobs, 0) as completed_jobs,
           coalesce(b.answered_requests, 0) as answered_requests,
           coalesce(b.total_requests, 0) as total_requests
    from users u
    join profiles p on p.user_id = u.id
    left join (
      select provider_id, avg(rating)::float as avg_rating, count(*)::int as review_count
      from reviews group by provider_id
    ) r on r.provider_id = u.id
    left join (
      select provider_id,
             count(*) filter (where status = 'completed')::int as completed_jobs,
             count(*) filter (where status in ('accepted', 'declined', 'completed'))::int as answered_requests,
             count(*)::int as total_requests
      from bookings group by provider_id
    ) b on b.provider_id = u.id
    where u.role = 'provider' and not u.suspended and coalesce(p.answers->>'kind', '') <> 'עסק שמחפש עובדים'
    order by p.completed_at desc
    limit 300`;
  return rows.map(toProvider);
}

// The saved onboarding answers of any user (used to match customers to providers).
export async function getAnswers(userId: number): Promise<Answers> {
  const rows = await sql`select answers from profiles where user_id = ${userId}`;
  return (rows[0]?.answers ?? {}) as Answers;
}

export async function getProvider(id: number): Promise<Provider | null> {
  if (!Number.isSafeInteger(id)) return null;
  const all = await listProviders();
  return all.find((p) => p.id === id) ?? null;
}

export async function listReviews(providerId: number): Promise<Review[]> {
  const rows = await sql`
    select id, reviewer_name, rating, comment, recommend, professionalism, communication,
           price, punctuality, provider_reply, created_at
    from reviews where provider_id = ${providerId}
    order by created_at desc limit 50`;
  return rows.map((r) => ({
    id: Number(r.id),
    reviewerName: String(r.reviewer_name),
    rating: Number(r.rating),
    comment: String(r.comment ?? ""),
    recommend: Boolean(r.recommend),
    professionalism: r.professionalism === null ? null : Number(r.professionalism),
    communication: r.communication === null ? null : Number(r.communication),
    price: r.price === null ? null : Number(r.price),
    punctuality: r.punctuality === null ? null : Number(r.punctuality),
    reply: (r.provider_reply as string | null) ?? null,
    createdAt: new Date(r.created_at as string).toISOString(),
  }));
}
