"use client";

import { useActionState, useState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { applyToJob, createJob, saveBusinessVideo, type JobState } from "./actions";
import { themes, type ThemeKey } from "@/lib/video";
import { EXTRA_OVER_MINIMUM, legalMinimum, minimumPayFor } from "@/lib/wage";

export function ApplyForm({ jobId, needsConsent }: { jobId: number; needsConsent: boolean }) {
  const [state, action, pending] = useActionState<JobState, FormData>(applyToJob, {});
  if (state.ok) return <p className="rounded-2xl bg-emerald-50 p-4 font-semibold text-emerald-700">✅ המועמדות נשלחה! העסק יעדכן אותך כאן ובהתראות.</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={jobId} />
      <label htmlFor="message" className="font-semibold">כמה מילים על עצמכם (לא חובה)</label>
      <textarea id="message" name="message" rows={3} maxLength={500} placeholder="למה מתאים לכם? יש ניסיון? מתי אתם פנויים?" className={`${inputClass} resize-none`} />
      {needsConsent && (
        <label className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm">
          <input type="checkbox" name="consent" required className="mt-1 h-5 w-5" />
          <span>ההורים שלי יודעים שאני מגיש/ה מועמדות לעבודה הזו ומסכימים. (מתחת לגיל 18 נדרש אישור הורים)</span>
        </label>
      )}
      {state.error && <p role="alert" className="text-sm font-semibold text-rose-600">{state.error}</p>}
      <button disabled={pending} className={btnPrimary}>{pending ? "שולח..." : "הגשת מועמדות"}</button>
    </form>
  );
}

export function NewJobForm() {
  const [state, action, pending] = useActionState<JobState, FormData>(createJob, {});
  const field = "flex flex-col gap-1.5 font-semibold";
  const [minAge, setMinAge] = useState(16);
  const [pay, setPay] = useState(minimumPayFor(16) + 3);
  const floor = minimumPayFor(minAge);
  return (
    <form action={action} className="flex flex-col gap-5">
      <label className={field}>שם המשרה
        <input name="title" defaultValue={state.values?.title} required maxLength={80} placeholder="קופאי/ת, מוכר/ת, שליח/ה, עוזר/ת מטבח..." className={`${inputClass} font-normal`} />
      </label>
      <div className="grid gap-5 sm:grid-cols-3">
        <label className={field}>גיל מינימום
          <input name="minAge" type="number" required min={14} max={99} value={minAge} onChange={(e) => setMinAge(Number(e.target.value))} className={`${inputClass} font-normal`} />
          <span className="text-xs font-normal text-slate-500">אתם קובעים. מי שצעיר מזה לא יראה את המשרה.</span>
        </label>
        <label className={field}>שכר לשעה (₪)
          <input name="pay" type="number" required min={floor} max={500} value={pay} onChange={(e) => setPay(Number(e.target.value))} className={`${inputClass} font-normal`} />
          <span className={`text-xs font-normal ${pay < floor ? "font-bold text-rose-600" : "text-slate-500"}`}>מינימום באתר לגיל {minAge}+: ₪{floor} (שכר מינימום חוקי ₪{legalMinimum(minAge)} + {EXTRA_OVER_MINIMUM})</span>
        </label>
        <label className={field}>כמה עובדים מחפשים
          <input name="openings" type="number" min={1} max={50} defaultValue={state.values?.openings ?? 1} className={`${inputClass} font-normal`} />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={field}>ימים
          <input name="days" defaultValue={state.values?.days} maxLength={120} placeholder="א׳-ה׳ ו/או סופי שבוע" className={`${inputClass} font-normal`} />
        </label>
        <label className={field}>שעות
          <input name="hours" defaultValue={state.values?.hours} maxLength={60} placeholder="16:00-21:00" className={`${inputClass} font-normal`} />
        </label>
      </div>
      <label className={field}>תיאור התפקיד
        <textarea name="description" defaultValue={state.values?.description} rows={5} maxLength={1000} placeholder="מה העבודה כוללת, מה חשוב לכם בעובד, האם צריך ניסיון..." className={`${inputClass} resize-none font-normal`} />
      </label>
      {state.error && <p role="alert" className="text-sm font-semibold text-rose-600">{state.error}</p>}
      <button disabled={pending} className={btnPrimary}>{pending ? "מפרסם..." : "פרסום המשרה"}</button>
    </form>
  );
}

export function BusinessVideoForm({ initialTheme, hasSaved }: { initialTheme: ThemeKey; hasSaved: boolean }) {
  const [state, action, pending] = useActionState<JobState, FormData>(saveBusinessVideo, {});
  const [theme, setTheme] = useState<ThemeKey>(initialTheme);
  return (
    <form action={action} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5 font-semibold">רוצים להוסיף משהו? (לא חובה)
        <textarea name="prompt" rows={3} maxLength={300} placeholder="אווירה טובה, צוות צעיר, גמישות במשמרות." className={`${inputClass} resize-none font-normal`} />
      </label>
      <fieldset>
        <legend className="mb-2 font-semibold">קול הקריין</legend>
        <div className="grid grid-cols-2 gap-3">
          {([["female", "🎙️ אישה"], ["male", "🎙️ גבר"]] as const).map(([k, label], i) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="voice" value={k} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-center font-semibold peer-checked:border-violet-500 peer-checked:bg-violet-50">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">צבעים</legend>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(themes) as ThemeKey[]).map((k) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="theme" value={k} checked={theme === k} onChange={() => setTheme(k)} className="peer sr-only" />
              <span className="flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 font-semibold peer-checked:border-violet-500">
                <span className="h-5 w-5 rounded-full" style={{ background: `linear-gradient(135deg, ${themes[k].from}, ${themes[k].to})` }} />
                {themes[k].label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p role="alert" className="text-sm font-semibold text-rose-600">{state.error}</p>}
      {state.ok && <p className="font-semibold text-emerald-700">✅ הסרטון נשמר ומוצג בדף העסק.</p>}
      <button disabled={pending} className={btnPrimary}>{pending ? "יוצר..." : hasSaved ? "עדכון הסרטון" : "יצירת סרטון"}</button>
    </form>
  );
}
