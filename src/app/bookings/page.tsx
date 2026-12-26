import Link from "next/link";
import { lessonSummary } from "@/lib/summary";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listBookings, statusLabel, todayIsrael, type BookingRow } from "@/lib/bookings";
import { categoryById, list, slotsFor, str } from "@/lib/survey";
import { cancelBooking, completeBooking, respondBooking, submitReview } from "./actions";
import { RescheduleForm } from "./forms";

export default function BookingsPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <BookingsContent />
      </Suspense>
    </Shell>
  );
}

const badge: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  accepted: "bg-emerald-100 text-emerald-800",
  declined: "bg-rose-100 text-rose-800",
  cancelled: "bg-slate-200 text-slate-600",
  completed: "bg-violet-100 text-violet-800",
};

const dateFmt = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const btn = "rounded-xl px-4 py-2 text-sm font-semibold transition";

async function BookingsContent() {
  const user = await requireUser();
  const bookings = await listBookings(user.id, user.role);
  const min = todayIsrael();

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">ההזמנות שלי</h1>
        <p className="mt-2 text-slate-500">
          {user.role === "provider" ? "כאן מאשרים או דוחים בקשות, ומסמנים שיעור שהושלם." : "כאן עוקבים אחרי הבקשות, משנים מועד ומשאירים ביקורת."}
        </p>

        {bookings.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white/70 p-10 text-center">
            <div className="text-5xl">🗓️</div>
            <p className="mt-4 text-lg font-semibold">עדיין אין הזמנות</p>
            {user.role === "customer" && (
              <Link href="/search" className="mt-2 inline-block font-semibold text-violet-600 hover:underline">מצאו נותן שירות ←</Link>
            )}
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-4">
            {bookings.map((b) => (
              <BookingCard key={b.id} b={b} role={user.role} min={min} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}

function Rate({ name, label }: { name: string; label: string }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm text-slate-600">
      {label}
      <select name={name} defaultValue="" className="rounded-lg border border-slate-200 bg-white px-2 py-1.5">
        <option value="">—</option>
        {[5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </select>
    </label>
  );
}

function BookingCard({ b, role, min }: { b: BookingRow; role: "customer" | "provider"; min: string }) {
  const other = role === "provider" ? b.customerName : b.providerName;
  const cat = categoryById(str(b.providerAnswers, "profession"));
  const open = b.status === "pending" || b.status === "accepted";

  return (
    <article className="rounded-3xl border border-white bg-white/85 p-5 shadow-lg shadow-violet-500/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            {role === "customer" ? (
              <Link href={`/provider/${b.providerId}`} className="hover:text-violet-600">{other}</Link>
            ) : (
              other
            )}
          </h2>
          {cat && role === "customer" && <p className="text-sm text-violet-600">{cat.emoji} {cat.label}</p>}
          <p className="mt-2 text-slate-700">
            📅 {dateFmt.format(new Date(`${b.date}T12:00:00Z`))} בשעה {b.slot}
          </p>
          {b.note && <p className="mt-1 text-sm text-slate-500">“{b.note}”</p>}
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${badge[b.status]}`}>{statusLabel[b.status]}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {role === "provider" && b.status === "pending" && (
          <>
            <form action={respondBooking.bind(null, b.id, true)}>
              <button className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>אישור</button>
            </form>
            <form action={respondBooking.bind(null, b.id, false)}>
              <button className={`${btn} bg-rose-50 text-rose-700 hover:bg-rose-100`}>דחייה</button>
            </form>
          </>
        )}
        {role === "provider" && b.status === "accepted" && b.date > min && (
          <p className="self-center text-sm text-slate-500">אפשר לסמן כהושלם מיום השיעור</p>
        )}
        {role === "provider" && b.status === "accepted" && b.date <= min && (
          <form action={completeBooking.bind(null, b.id)}>
            <button className={`${btn} bg-violet-600 text-white hover:bg-violet-700`}>סימון כהושלם</button>
          </form>
        )}
        {role === "customer" && (b.status === "accepted" || b.status === "completed") && !b.paid && (
          <Link href={`/pay/${b.id}`} className={`${btn} bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white`}>💳 תשלום</Link>
        )}
        {b.paid && <span className={`${btn} bg-emerald-50 text-emerald-700`}>שולם ✔</span>}
        {role === "provider" && (b.status === "accepted" || b.status === "completed") && (
          <Link href={`/homework?student=${b.customerId}`} className={`${btn} bg-violet-50 text-violet-700 hover:bg-violet-100`}>📚 שיעורי בית לתלמיד</Link>
        )}
        {open && (
          <form action={cancelBooking.bind(null, b.id)}>
            <button className={`${btn} bg-slate-100 text-slate-700 hover:bg-slate-200`}>ביטול</button>
          </form>
        )}
      </div>

      {role === "customer" && open && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-violet-600">שינוי מועד</summary>
          <RescheduleForm
            bookingId={b.id}
            slots={slotsFor(str(b.providerAnswers, "hours"))}
            days={list(b.providerAnswers, "days")}
            min={min}
          />
        </details>
      )}

      {role === "customer" && b.status === "completed" && !b.hasReview && (
        <details className="mt-3" open>
          <summary className="cursor-pointer text-sm font-semibold text-violet-600">השאירו ביקורת</summary>
          <form action={submitReview} className="mt-3 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4">
            <input type="hidden" name="bookingId" value={b.id} />
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">דירוג כללי *</legend>
              <div className="flex flex-row-reverse justify-end gap-1">
                {[5, 4, 3, 2, 1].map((n) => (
                  <label key={n} className="cursor-pointer">
                    <input type="radio" name="rating" value={n} required className="peer sr-only" />
                    <span className="block text-4xl text-slate-300 transition peer-checked:text-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500">★</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <textarea name="comment" rows={3} maxLength={1000} placeholder="איך היה? (לא חובה)" className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5" />
            <div className="grid gap-2 sm:grid-cols-2">
              <Rate name="professionalism" label="מקצועיות" />
              <Rate name="communication" label="תקשורת" />
              <Rate name="price" label="מחיר" />
              <Rate name="punctuality" label="דייקנות" />
            </div>
            <div className="flex gap-4 text-sm">
              <span className="font-semibold">ממליצים?</span>
              <label className="flex items-center gap-1.5"><input type="radio" name="recommend" value="yes" defaultChecked /> כן</label>
              <label className="flex items-center gap-1.5"><input type="radio" name="recommend" value="no" /> לא</label>
            </div>
            <button className="w-fit rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-6 py-2.5 font-semibold text-white">שליחת ביקורת</button>
          </form>
        </details>
      )}
      {b.status === "completed" && (
        <details className="mt-3 rounded-2xl bg-violet-50 p-3">
          <summary className="cursor-pointer font-semibold text-violet-700">📝 סיכום שיעור אוטומטי</summary>
          <p className="mt-2 text-slate-700">{lessonSummary(b, role)}</p>
        </details>
      )}
      {b.status === "completed" && b.hasReview && role === "customer" && (
        <p className="mt-3 text-sm text-emerald-700">תודה על הביקורת ✅</p>
      )}
    </article>
  );
}
