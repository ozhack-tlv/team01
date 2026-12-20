import "server-only";
import { sql } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import { listProviders, type Provider } from "@/lib/providers";
import { str } from "@/lib/survey";

export const SOS_HOURS = 3; // a request stays open this long

export type Sos = {
  id: number;
  customerId: number;
  customerName: string;
  category: string;
  details: string;
  city: string;
  neighborhood: string;
  status: "open" | "closed";
  createdAt: string;
  expired: boolean;
};

type Row = Record<string, unknown>;

function toSos(r: Row): Sos {
  const createdAt = new Date(r.created_at as string).toISOString();
  return {
    id: Number(r.id),
    customerId: Number(r.customer_id),
    customerName: String(r.first_name ?? ""),
    category: String(r.category),
    details: String(r.details),
    city: String(r.city),
    neighborhood: String(r.neighborhood),
    status: r.status === "closed" ? "closed" : "open",
    createdAt,
    expired: Date.now() - new Date(createdAt).getTime() > SOS_HOURS * 3600_000,
  };
}

export async function getSos(id: number): Promise<Sos | null> {
  if (!Number.isSafeInteger(id)) return null;
  const rows = await sql`select s.*, u.first_name from sos_requests s join users u on u.id = s.customer_id where s.id = ${id}`;
  return rows[0] ? toSos(rows[0]) : null;
}

export async function mySos(customerId: number): Promise<Sos[]> {
  const rows = await sql`select s.*, u.first_name from sos_requests s join users u on u.id = s.customer_id where s.customer_id = ${customerId} order by s.created_at desc limit 5`;
  return rows.map(toSos);
}

// Open requests in this provider's category and city (what they get as a notification).
export async function openSosFor(providerId: number, category: string, city: string): Promise<Sos[]> {
  if (!category || !city) return [];
  const rows = await sql`
    select s.*, u.first_name from sos_requests s join users u on u.id = s.customer_id
    where s.status = 'open' and s.category = ${category} and s.city = ${city}
      and s.created_at > now() - make_interval(hours => ${SOS_HOURS})
      and not exists (select 1 from sos_responses r where r.request_id = s.id and r.provider_id = ${providerId})
    order by s.created_at desc limit 5`;
  return rows.map(toSos);
}

const DEMO_DELAYS_SEC = [5, 11, 18];

// Demo providers "answer" a few seconds after the request, nearest first (computed when the page is read).
export async function letDemoProvidersRespond(s: Sos) {
  if (s.status !== "open" || s.expired) return;
  const age = (Date.now() - new Date(s.createdAt).getTime()) / 1000;
  if (age < DEMO_DELAYS_SEC[0]) return;
  const all = (await listProviders()).filter((p) => p.isDemo && str(p.a, "profession") === s.category);
  const near = all
    .map((p) => ({ p, km: distanceKm(s.city, s.neighborhood, str(p.a, "city"), str(p.a, "neighborhood")) }))
    .sort((a, b) => (a.km ?? 999) - (b.km ?? 999) || b.p.trust.score - a.p.trust.score)
    .slice(0, DEMO_DELAYS_SEC.length);
  for (const [i, { p }] of near.entries()) {
    if (age < DEMO_DELAYS_SEC[i]) continue;
    const done = await sql`insert into sos_responses (request_id, provider_id) values (${s.id}, ${p.id}) on conflict do nothing returning id`;
    if (done.length) await sayAvailable(p.id, s.customerId, p.firstName);
  }
}

export async function sayAvailable(providerId: number, customerId: number, name: string) {
  const body = `היי! ראיתי שאת/ה צריך/ה עזרה עכשיו. אני ${name}, אני פנוי/ה ואשמח לעזור. אפשר לדבר כאן או בשיחת וידאו.`;
  await sql`insert into messages (sender_id, receiver_id, body) values (${providerId}, ${customerId}, ${body})`;
}

export async function responders(requestId: number): Promise<{ p: Provider; at: string }[]> {
  const rows = await sql`select provider_id, created_at from sos_responses where request_id = ${requestId} order by created_at`;
  if (!rows.length) return [];
  const all = await listProviders();
  const out: { p: Provider; at: string }[] = [];
  for (const r of rows) {
    const p = all.find((x) => x.id === Number(r.provider_id));
    if (p) out.push({ p, at: new Date(r.created_at as string).toISOString() });
  }
  return out;
}
