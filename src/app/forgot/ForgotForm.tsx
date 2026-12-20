"use client";

import Link from "next/link";
import { useActionState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { requestReset, type ResetState } from "./actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(requestReset, {});
  if (state.sent) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-2xl bg-emerald-50 p-4 font-semibold text-emerald-700">✅ אם החשבון קיים, הצוות קיבל את הבקשה. פנו אל נציג הצוות כדי לקבל סיסמה זמנית, והחליפו אותה אחרי הכניסה (בדף &quot;החשבון שלי&quot;).</p>
        <Link href="/signin" className="text-center font-semibold text-violet-600 hover:underline">חזרה לכניסה</Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5">
      <input name="login" required dir="ltr" maxLength={120} placeholder="אימייל או שם משתמש" autoComplete="username" className={`${inputClass} text-start`} />
      {state.error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
      <button disabled={pending} className={btnPrimary}>{pending ? "שולח..." : "שליחת בקשה"}</button>
      <Link href="/signin" className="text-center font-semibold text-violet-600 hover:underline">חזרה לכניסה</Link>
    </form>
  );
}
