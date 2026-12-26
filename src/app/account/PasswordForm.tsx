"use client";

import { useActionState } from "react";
import { changePassword, type FormState } from "@/app/auth-actions";
import { btnPrimary, inputClass } from "@/components/nearme";

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <input name="current" aria-label="סיסמה נוכחית" type="password" required dir="ltr" placeholder="סיסמה נוכחית" autoComplete="current-password" className={`${inputClass} text-start`} />
      <input name="next" aria-label="סיסמה חדשה" type="password" required minLength={8} dir="ltr" placeholder="סיסמה חדשה (לפחות 8 תווים)" autoComplete="new-password" className={`${inputClass} text-start`} />
      {state.error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>
      )}
      {state.values?.done && (
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">הסיסמה הוחלפה ✅ מכשירים אחרים נותקו מהחשבון</p>
      )}
      <button disabled={pending} className={btnPrimary}>{pending ? "מחליפים..." : "החלפת סיסמה"}</button>
    </form>
  );
}
