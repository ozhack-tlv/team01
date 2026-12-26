"use server";

import { revalidatePath } from "next/cache";
import { checkSlot, todayIsrael } from "@/lib/bookings";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export type BookingState = { error?: string; ok?: boolean };

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);
const score = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

function refresh(providerId?: number) {
  revalidatePath("/bookings");
  revalidatePath("/search");
  revalidatePath("/home");
  if (providerId) revalidatePath(`/provider/${providerId}`);
}

// Customer asks a provider for a lesson/service.
export async function createBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const user = await requireUser();
  if (user.role !== "customer") return { error: "רק לקוחות יכולים להזמין שירות" };
  const providerId = Number(formData.get("providerId"));
  const date = clean(formData.get("date"), 10);
  const slot = clean(formData.get("slot"), 10);
  const note = clean(formData.get("note"), 500);
  if (!Number.isSafeInteger(providerId)) return { error: "נותן השירות לא נמצא" };
  if (!date || !slot) return { error: "בחרו תאריך ושעה" };

  try {
    const exists = await sql`select 1 from users where id = ${providerId} and role = 'provider' and not suspended`;
    if (!exists.length) return { error: "נותן השירות לא נמצא" };
    const problem = await checkSlot(providerId, date, slot);
    if (problem) return { error: problem };
    await sql`insert into bookings (customer_id, provider_id, booking_date, slot, note)
              values (${user.id}, ${providerId}, ${date}, ${slot}, ${note})`;
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע. נסו שוב" };
  }
  refresh(providerId);
  return { ok: true };
}

// Customer moves a booking to another time; the provider has to approve again.
export async function rescheduleBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const user = await requireUser();
  const id = Number(formData.get("bookingId"));
  const date = clean(formData.get("date"), 10);
  const slot = clean(formData.get("slot"), 10);
  if (!Number.isSafeInteger(id) || !date || !slot) return { error: "בחרו תאריך ושעה" };

  try {
    const rows = await sql`select provider_id, status from bookings where id = ${id} and customer_id = ${user.id}`;
    const b = rows[0];
    if (!b || !["pending", "accepted"].includes(b.status)) return { error: "אי אפשר לשנות את ההזמנה הזו" };
    const problem = await checkSlot(Number(b.provider_id), date, slot, id);
    if (problem) return { error: problem };
    await sql`update bookings set booking_date = ${date}, slot = ${slot}, status = 'pending', updated_at = now()
              where id = ${id} and customer_id = ${user.id}`;
    refresh(Number(b.provider_id));
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע. נסו שוב" };
  }
  return { ok: true };
}

// Either side can cancel a booking that is still open.
export async function cancelBooking(id: number) {
  const user = await requireUser();
  await sql`update bookings set status = 'cancelled', updated_at = now()
            where id = ${id} and status in ('pending', 'accepted')
              and (customer_id = ${user.id} or provider_id = ${user.id})`;
  refresh();
}

// Provider accepts or declines a request.
export async function respondBooking(id: number, accept: boolean) {
  const user = await requireUser();
  if (user.role !== "provider") return;
  if (accept) {
    // Don't accept two bookings for the same date and hour.
    await sql`update bookings b set status = 'accepted', updated_at = now()
              where b.id = ${id} and b.provider_id = ${user.id} and b.status = 'pending'
                and not exists (select 1 from bookings o where o.provider_id = b.provider_id
                  and o.booking_date = b.booking_date and o.slot = b.slot and o.status = 'accepted' and o.id <> b.id)`;
  } else {
    await sql`update bookings set status = 'declined', updated_at = now()
              where id = ${id} and provider_id = ${user.id} and status = 'pending'`;
  }
  refresh();
}

// Provider marks the service as done, from the day of the lesson on: this lets the customer write a review.
export async function completeBooking(id: number) {
  const user = await requireUser();
  await sql`update bookings set status = 'completed', updated_at = now()
            where id = ${id} and provider_id = ${user.id} and status = 'accepted'
              and booking_date <= ${todayIsrael()}::date`;
  refresh(user.id);
}

// Customer reviews a completed booking (once).
export async function submitReview(formData: FormData) {
  const user = await requireUser();
  const bookingId = Number(formData.get("bookingId"));
  const rating = score(formData.get("rating"));
  if (!Number.isSafeInteger(bookingId) || !rating) return;
  const comment = clean(formData.get("comment"), 1000);
  const recommend = formData.get("recommend") !== "no";

  const rows = await sql`select provider_id from bookings
                         where id = ${bookingId} and customer_id = ${user.id} and status = 'completed'`;
  if (!rows[0]) return;
  const name = `${user.firstName} ${user.lastName.slice(0, 1)}׳`;
  await sql`
    insert into reviews (booking_id, provider_id, reviewer_id, reviewer_name, rating, comment, recommend,
                         professionalism, communication, price, punctuality)
    values (${bookingId}, ${Number(rows[0].provider_id)}, ${user.id}, ${name}, ${rating}, ${comment}, ${recommend},
            ${score(formData.get("professionalism"))}, ${score(formData.get("communication"))},
            ${score(formData.get("price"))}, ${score(formData.get("punctuality"))})
    on conflict (booking_id) do nothing`;
  refresh(Number(rows[0].provider_id));
}

// Provider answers a review on their own profile.
export async function replyReview(formData: FormData) {
  const user = await requireUser();
  const reviewId = Number(formData.get("reviewId"));
  const reply = clean(formData.get("reply"), 1000);
  if (!Number.isSafeInteger(reviewId) || !reply) return;
  await sql`update reviews set provider_reply = ${reply} where id = ${reviewId} and provider_id = ${user.id}`;
  refresh(user.id);
}
