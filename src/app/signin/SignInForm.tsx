"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type FormState } from "@/app/auth-actions";
import { btnPrimary, inputClass } from "@/components/nearme";

export function SignInForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});

  return (
    <form action={action} onSubmit={() => sessionStorage.removeItem("nm_uid")} className="flex flex-col gap-5">
      <input name="login" required dir="ltr" placeholder="אימייל או שם משתמש" defaultValue={state.values?.login} autoComplete="username" className={`${inputClass} text-start`} />
      <input name="password" type="password" required dir="ltr" placeholder="סיסמה" autoComplete="current-password" className={`${inputClass} text-start`} />
      {state.error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={btnPrimary}>
        {pending ? "נכנסים..." : "כניסה"}
      </button>
      <p className="text-center text-sm"><Link href="/forgot" className="font-semibold text-violet-600 hover:underline">שכחתי סיסמה</Link></p>
      <p className="text-center text-slate-500">
        חדשים כאן?{" "}
        <Link href="/signup" className="font-semibold text-violet-600 hover:underline">
          הרשמה
        </Link>
      </p>
    </form>
  );
}
