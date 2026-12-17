import "server-only";
import { sql } from "@/lib/db";
import { dayNameOf, list, slotsFor, str, type Answers } from "@/lib/survey";

export type BookingStatus = "pending" | "accepted" | "declined" | "cancelled" | "completed";

export const statusLabel: Record<BookingStatus, string> = {
  pending: "ממתין לאישור",
  accepted: "אושר",
  declined: "נדחה",
  cancelled: "בוטל",
  completed: "הושלם",
};

export type BookingRow = {
  id: number;
  customerId: number;
  providerId: number;
  customerName: string;
  providerName: string;
  providerAnswers: Answers;
  date: string;
  slot: string;
  note: string;
  status: BookingStatus;
  hasReview: boolean;
  paid: boolean;
  updatedAt: string;
};

export const todayIsrael = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());

// Returns a Hebrew error message, or null when the date and time can be booked.
export async function checkSlot(providerId: number, date: string, slot: string, ignoreBookingId = 0): Promise<string | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T12:00:00Z`))) return "בחרו תאריך תקין";
  const today = todayIsrael();
  if (date < today) return "אי אפשר להזמין לתאריך שעבר";
  const limit = new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  if (date > limit) return "אפשר להזמין עד חצי שנה קדימה";

  const rows = await sql`select answers from profiles where user_id = ${providerId}`;
  const a = (rows[0]?.answers ?? {}) as Answers;
  const day = dayNameOf(date);
  const providerDays = list(a, "days");
  if (providerDays.length && !providerDays.includes(day)) return `נותן השירות לא פנוי ביום ${day}`;
  if (!slotsFor(str(a, "hours")).includes(slot)) return "בחרו שעה מתוך השעות שנותן השירות פנוי בהן";

  const clash = await sql`
    select 1 from bookings
    where provider_id = ${providerId} and booking_date = ${date} and slot = ${slot}
      and status = 'accepted' and id <> ${ignoreBookingId} limit 1`;
  if (clash.length) return "השעה הזו כבר תפוסה. בחרו שעה אחרת";
  return null;
}

export async function listBookings(userId: number, role: "customer" | "provider"): Promise<BookingRow[]> {
  const rows = await sql`
    select b.id, b.customer_id, b.provider_id, b.booking_date::text as booking_date, b.slot, b.note, b.status, b.paid_at, b.updated_at,
           c.first_name || ' ' || c.last_name as customer_name,
           pr.first_name || ' ' || pr.last_name as provider_name,
           pp.answers as provider_answers,
           exists (select 1 from reviews r where r.booking_id = b.id) as has_review
    from bookings b
    join users c on c.id = b.customer_id
    join users pr on pr.id = b.provider_id
    left join profiles pp on pp.user_id = b.provider_id
    where (${role}::text = 'provider' and b.provider_id = ${userId})
       or (${role}::text = 'customer' and b.customer_id = ${userId})
    order by b.booking_date desc, b.slot desc
    limit 100`;
  return rows.map((r) => ({
    id: Number(r.id),
    customerId: Number(r.customer_id),
    providerId: Number(r.provider_id),
    customerName: String(r.customer_name),
    providerName: String(r.provider_name),
    providerAnswers: (r.provider_answers ?? {}) as Answers,
    date: String(r.booking_date),
    slot: String(r.slot),
    note: String(r.note ?? ""),
    status: r.status as BookingStatus,
    hasReview: Boolean(r.has_review),
    paid: Boolean(r.paid_at),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  }));
}

export async function pendingCountFor(providerId: number): Promise<number> {
  const rows = await sql`select count(*)::int as c from bookings where provider_id = ${providerId} and status = 'pending'`;
  return Number(rows[0]?.c ?? 0);
}
