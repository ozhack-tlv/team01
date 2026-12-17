"use client";

import { useActionState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { assignHomework, completeHomework, type HwState } from "./actions";

export function AssignForm({ students, min, preselect }: { students: { id: number; name: string }[]; min: string; preselect: number }) {
  const [state, action, pending] = useActionState<HwState, FormData>(assignHomework, {});
  return (
    <form action={action} className="flex flex-col gap-3 rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5">
      <h2 className="text-xl font-bold">משימה חדשה</h2>
      <select name="student" required aria-label="תלמיד" className={inputClass} defaultValue={students.some((s) => s.id === preselect) ? String(preselect) : ""}>
        <option value="" disabled>בחרו תלמיד</option>
        {students.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
      <input name="title" required maxLength={120} placeholder="כותרת, למשל: תרגילי אלגברה עמוד 42" aria-label="כותרת המשימה" className={inputClass} />
      <textarea name="details" maxLength={1000} rows={3} placeholder="פרטים (לא חובה)" aria-label="פרטים" className={inputClass} />
      <label className="flex items-center gap-3 text-slate-600">
        להגשה עד
        <input type="date" name="due" min={min} className={`${inputClass} max-w-52`} />
      </label>
      {state.error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">המשימה נשלחה לתלמיד ✔</p>}
      <button disabled={pending} className={btnPrimary}>{pending ? "שולח..." : "שליחה לתלמיד"}</button>
    </form>
  );
}

export function DoneForm({ id }: { id: number }) {
  const [state, action, pending] = useActionState<HwState, FormData>(completeHomework.bind(null, id), {});
  return (
    <form action={action} className="mt-4 flex flex-col gap-3 rounded-2xl bg-violet-50/70 p-4">
      <fieldset>
        <legend className="font-semibold">כמה היה קשה? (1 קל, 5 קשה מאוד)</legend>
        <div className="mt-2 flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name="difficulty" value={n} required className="peer sr-only" />
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-lg font-bold peer-checked:border-violet-600 peer-checked:bg-violet-600 peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-violet-600">{n}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <input name="note" maxLength={500} placeholder="הערה למורה (לא חובה)" aria-label="הערה למורה" className={inputClass} />
      {state.error && <p role="alert" className="text-sm font-medium text-rose-700">{state.error}</p>}
      <button disabled={pending} className={`${btnPrimary} py-3`}>{pending ? "שומר..." : "סימנתי שעשיתי ✔"}</button>
    </form>
  );
}
