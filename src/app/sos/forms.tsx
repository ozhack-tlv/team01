"use client";

import { useActionState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { categories } from "@/lib/survey";
import { createSos, type SosState } from "./actions";

export function SosForm({ defaults }: { defaults: string[] }) {
  const [state, action, pending] = useActionState<SosState, FormData>(createSos, {});
  const list = [...categories].sort((a, b) => Number(defaults.includes(b.id)) - Number(defaults.includes(a.id)));
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-semibold">במה צריך עזרה?
        <select name="category" required defaultValue={defaults[0] ?? ""} className={`${inputClass} font-normal`}>
          <option value="" disabled>בחרו תחום</option>
          {list.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 font-semibold">מה בדיוק צריך? (לא חובה)
        <textarea name="details" rows={3} maxLength={500} placeholder="לדוגמה: מבחן במתמטיקה מחר, צריך הסבר על פונקציות" className={`${inputClass} resize-none font-normal`} />
      </label>
      {state.error && <p role="alert" className="text-sm font-semibold text-rose-600">{state.error}</p>}
      <button disabled={pending} className={`${btnPrimary} bg-none bg-rose-600 shadow-rose-500/30 hover:shadow-rose-500/40`}>{pending ? "שולח..." : "🚨 אני צריך/ה מישהו עכשיו"}</button>
    </form>
  );
}
