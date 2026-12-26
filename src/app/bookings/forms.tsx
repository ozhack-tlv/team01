"use client";

import Link from "next/link";
import { useActionState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { createBooking, rescheduleBooking, type BookingState } from "./actions";

type Props = { slots: string[]; days: string[]; min: string };

// Booking request form shown on a provider's profile (customers only).
export function BookingForm({ providerId, slots, days, min }: Props & { providerId: number }) {
  const [state, action, pending] = useActionState<BookingState, FormData>(createBooking, {});

  if (state.ok) {
    return (
      <div className="rounded-2xl bg-emerald-50 p-5 text-emerald-800">
        <p className="font-bold">הבקשה נשלחה ✅</p>
        <p className="mt-1 text-sm">נותן השירות יאשר או ידחה, ותראו את העדכון בהזמנות שלכם.</p>
        <Link href="/bookings" className="mt-3 inline-block font-semibold underline">להזמנות שלי</Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="providerId" value={providerId} />
      {days.length > 0 && <p className="text-sm text-slate-500">פנוי בימים: {days.join(", ")}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <input type="date" name="date" aria-label="תאריך" min={min} required className={inputClass} />
        <select name="slot" aria-label="שעה" required defaultValue="" className={inputClass}>
          <option value="" disabled>בחרו שעה</option>
          {slots.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <textarea name="note" aria-label="הערה" maxLength={500} rows={3} placeholder="הערה לנותן השירות (לא חובה)" className={`${inputClass} resize-none`} />
      {state.error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>
      )}
      <button disabled={pending} className={btnPrimary}>{pending ? "שולחים..." : "שליחת בקשת הזמנה"}</button>
    </form>
  );
}

export function RescheduleForm({ bookingId, slots, days, min }: Props & { bookingId: number }) {
  const [state, action, pending] = useActionState<BookingState, FormData>(rescheduleBooking, {});

  return (
    <form action={action} className="mt-3 flex flex-col gap-3 rounded-2xl bg-slate-50 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      {days.length > 0 && <p className="text-sm text-slate-500">פנוי בימים: {days.join(", ")}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <input type="date" name="date" aria-label="תאריך" min={min} required className={inputClass} />
        <select name="slot" aria-label="שעה" required defaultValue="" className={inputClass}>
          <option value="" disabled>שעה חדשה</option>
          {slots.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {state.error && <p role="alert" className="text-sm font-medium text-rose-700">{state.error}</p>}
      {state.ok && <p className="text-sm font-medium text-emerald-700">עודכן. ממתין לאישור מחדש ✅</p>}
      <button disabled={pending} className="w-fit rounded-xl bg-violet-600 px-5 py-2.5 font-semibold text-white disabled:opacity-60">
        {pending ? "מעדכנים..." : "שמירת מועד חדש"}
      </button>
    </form>
  );
}
