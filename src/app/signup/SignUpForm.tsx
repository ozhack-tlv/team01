"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type FormState } from "@/app/auth-actions";
import { btnPrimary, inputClass } from "@/components/nearme";

const roles = [
  { value: "customer", emoji: "🔎", title: "לקוח", text: "אני מחפש שירות: שיעור פרטי, מאמן, עזרה בבית ועוד." },
  { value: "provider", emoji: "🛠️", title: "נותן שירות", text: "אני מציע שירות ורוצה למצוא לקוחות באזור שלי." },
];

export function SignUpForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, {});
  const v = state.values ?? {};

  return (
    <form action={action} onSubmit={() => sessionStorage.removeItem("nm_uid")} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-semibold">מי אתם?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {roles.map((r) => (
            <label key={r.value} className="cursor-pointer">
              <input type="radio" name="role" value={r.value} defaultChecked={v.role === r.value} required className="peer sr-only" />
              <div className="h-full rounded-2xl border-2 border-slate-200 bg-white p-4 transition hover:border-violet-300 peer-checked:border-violet-500 peer-checked:bg-violet-50 peer-checked:shadow-lg peer-checked:shadow-violet-500/10 peer-focus-visible:ring-4 peer-focus-visible:ring-violet-500/20">
                <div className="text-3xl">{r.emoji}</div>
                <div className="mt-2 text-lg font-bold">{r.title}</div>
                <p className="mt-1 text-sm leading-6 text-slate-500">{r.text}</p>
              </div>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-semibold">אני</legend>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: "male", label: "זכר", emoji: "👦" },
            { value: "female", label: "נקבה", emoji: "👧" },
          ].map((o) => (
            <label key={o.value} className="cursor-pointer">
              <input type="radio" name="gender" value={o.value} defaultChecked={v.gender === o.value} required className="peer sr-only" />
              <div className="rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-center font-semibold transition hover:border-violet-300 peer-checked:border-violet-500 peer-checked:bg-violet-50 peer-focus-visible:ring-4 peer-focus-visible:ring-violet-500/20">
                {o.emoji} {o.label}
              </div>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <input name="first_name" required maxLength={40} placeholder="שם פרטי" defaultValue={v.first_name} autoComplete="given-name" className={inputClass} />
        <input name="last_name" required maxLength={40} placeholder="שם משפחה" defaultValue={v.last_name} autoComplete="family-name" className={inputClass} />
      </div>
      <input name="username" required maxLength={20} dir="ltr" placeholder="שם משתמש (באנגלית)" defaultValue={v.username} autoComplete="username" className={`${inputClass} text-start`} />
      <input name="email" type="email" required maxLength={120} dir="ltr" placeholder="אימייל" defaultValue={v.email} autoComplete="email" className={`${inputClass} text-start`} />
      <input name="password" type="password" required minLength={6} dir="ltr" placeholder="סיסמה (לפחות 6 תווים)" autoComplete="new-password" className={`${inputClass} text-start`} />

      <label className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm leading-6">
        <input type="checkbox" name="terms" required className="mt-1 h-5 w-5 shrink-0" />
        <span>קראתי ואני מסכים/ה ל<Link href="/terms" target="_blank" className="font-semibold text-violet-600 underline">תנאי השימוש והפרטיות</Link>. אם אני מתחת לגיל 18, ההורים שלי יודעים ומסכימים.</span>
      </label>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {state.error}
        </p>
      )}

      <button disabled={pending} className={btnPrimary}>
        {pending ? "יוצרים חשבון..." : "המשך"}
      </button>
      <p className="text-center text-slate-500">
        כבר יש לכם חשבון?{" "}
        <Link href="/signin" className="font-semibold text-violet-600 hover:underline">
          כניסה
        </Link>
      </p>
    </form>
  );
}
