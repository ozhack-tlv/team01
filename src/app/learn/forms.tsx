"use client";

import { useActionState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { categories } from "@/lib/survey";
import { learningCategories } from "@/lib/learning";
import { createTrack, type LearnState } from "./actions";

export function TrackForm() {
  const [state, action, pending] = useActionState<LearnState, FormData>(createTrack, {});
  const cats = categories.filter((c) => (learningCategories as readonly string[]).includes(c.id));
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-semibold">מה רוצים ללמוד?
        <select name="category" required defaultValue="" className={`${inputClass} font-normal`}>
          <option value="" disabled>בחרו תחום</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 font-semibold">מה המטרה שלכם?
        <input name="goal" required minLength={2} maxLength={120} placeholder="בגרות במתמטיקה 5 יח״ל, לנגן גיטרה, לעבור טסט..." className={`${inputClass} font-normal`} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 font-semibold">כמה שבועות יש לכם?
          <select name="weeks" defaultValue="6" className={`${inputClass} font-normal`}>
            {[2, 3, 4, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n} שבועות</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">שיעורים בשבוע
          <select name="perWeek" defaultValue="2" className={`${inputClass} font-normal`}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      {state.error && <p role="alert" className="text-sm font-semibold text-rose-600">{state.error}</p>}
      <button disabled={pending} className={btnPrimary}>{pending ? "בונים תוכנית..." : "🎯 בנו לי מסלול"}</button>
    </form>
  );
}
