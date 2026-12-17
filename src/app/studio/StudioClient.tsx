"use client";

import { useActionState, useMemo, useState } from "react";
import { AdPlayer } from "@/components/AdPlayer";
import { btnPrimary, inputClass } from "@/components/nearme";
import { roleTitle, type Gender } from "@/lib/gender";
import { buildScript, themes, totalSeconds, type ThemeKey, type VideoInput } from "@/lib/video";
import { saveVideo, type StudioState } from "./actions";

type Base = Omit<VideoInput, "prompt" | "theme" | "voice" | "professionTitle">;

type Props = {
  base: Base;
  category: string;
  gender: Gender | null; // the provider's own gender from sign-up (null for old accounts)
  initialPrompt: string;
  initialTheme: ThemeKey;
  initialVoice: Gender;
  hasSaved: boolean;
};

export function StudioClient({ base, category, gender, initialPrompt, initialTheme, initialVoice, hasSaved }: Props) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [theme, setTheme] = useState<ThemeKey>(initialTheme);
  const [voice, setVoice] = useState<Gender>(initialVoice);
  const [generated, setGenerated] = useState(initialPrompt.length >= 10);
  const [state, action, pending] = useActionState<StudioState, FormData>(saveVideo, {});

  // The preview script is rebuilt only when the user presses "create".
  const [snap, setSnap] = useState({ prompt: initialPrompt, theme: initialTheme, voice: initialVoice });
  const script = useMemo(
    () => buildScript({ ...base, professionTitle: roleTitle(category, gender ?? snap.voice), prompt: snap.prompt, theme: snap.theme, voice: snap.voice }),
    [base, category, gender, snap],
  );
  const dirty = generated && (snap.prompt !== prompt || snap.theme !== theme || snap.voice !== voice);

  const example = "אני מסביר בסבלנות ובצורה ברורה. כל שיעור מתחיל בהיכרות קצרה. מתרגלים הרבה דוגמאות עד שמבינים באמת. התלמידים שלי משפרים ציון כבר אחרי כמה שיעורים!";

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form action={action} className="flex flex-col gap-5">
        <div>
          <label htmlFor="prompt" className="font-semibold">מה תרצו שיופיע בסרטון?</label>
          <p className="mt-1 text-sm text-slate-500">
            כתבו במילים שלכם. כל משפט הופך לסצנה עם כתוביות, והקריינות אומרת אותו בדיוק כמו שכתבתם.
          </p>
          <textarea
            id="prompt"
            name="prompt"
            rows={7}
            maxLength={800}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="לדוגמה: אני מסביר בסבלנות. כל שיעור מתחיל בהיכרות קצרה..."
            className={`${inputClass} mt-3 resize-none leading-7`}
          />
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <button type="button" onClick={() => setPrompt(example)} className="font-semibold text-violet-600 hover:underline">להכניס דוגמה</button>
            <span>{prompt.length}/800</span>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 font-semibold">קול הקריין</legend>
          <div className="grid grid-cols-2 gap-3">
            {([["male", "🎙️ גבר"], ["female", "🎙️ אישה"]] as const).map(([k, label]) => (
              <label key={k} className="cursor-pointer">
                <input type="radio" name="voice" value={k} checked={voice === k} onChange={() => setVoice(k)} className="peer sr-only" />
                <span className="block rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-center font-semibold transition peer-checked:border-violet-500 peer-checked:bg-violet-50 peer-focus-visible:ring-4 peer-focus-visible:ring-violet-500/20">
                  {label}
                </span>
              </label>
            ))}
          </div>
          {!gender && <p className="mt-2 text-xs text-slate-500">בחירת הקול קובעת גם את לשון הטקסט, כי לא מופיע בפרופיל אם אתם זכר או נקבה.</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold">צבעים</legend>
          <div className="flex flex-wrap gap-3">
            {(Object.keys(themes) as ThemeKey[]).map((k) => (
              <label key={k} className="cursor-pointer">
                <input type="radio" name="theme" value={k} checked={theme === k} onChange={() => setTheme(k)} className="peer sr-only" />
                <span
                  className="block rounded-2xl border-2 border-transparent px-4 py-2 text-sm font-semibold text-white shadow peer-checked:border-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500"
                  style={{ background: `linear-gradient(135deg, ${themes[k].from}, ${themes[k].to})` }}
                >
                  {themes[k].label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={prompt.trim().length < 10}
            onClick={() => {
              setSnap({ prompt, theme, voice });
              setGenerated(true);
            }}
            className={`${btnPrimary} flex-1`}
          >
            {generated ? "יצירה מחדש" : "יצירת סרטון ✨"}
          </button>
          <button
            disabled={pending || !generated || dirty}
            className="inline-flex flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-4 text-lg font-semibold text-slate-800 shadow-sm transition hover:border-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "שומרים..." : "שמירה בפרופיל"}
          </button>
        </div>
        {dirty && <p className="text-sm text-amber-700">שיניתם את הטקסט, הקול או הצבעים. לחצו &quot;יצירה מחדש&quot; כדי לראות את העדכון.</p>}
        {state.error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
        {state.saved && <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">נשמר ✅ הסרטון מופיע עכשיו בפרופיל שלכם.</p>}
        {hasSaved && !state.saved && <p className="text-sm text-slate-500">כבר יש לכם סרטון שמור בפרופיל. שמירה חדשה תחליף אותו.</p>}
      </form>

      <div>
        {generated ? (
          <>
            <AdPlayer key={`${snap.theme}-${snap.voice}-${snap.prompt}`} script={script} />
            <p className="mt-3 text-center text-sm text-slate-500">
              {script.scenes.length} סצנות · בערך {Math.round(totalSeconds(script))} שניות
            </p>
          </>
        ) : (
          <div className="mx-auto grid aspect-[9/16] w-full max-w-xs place-items-center rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-8 text-center text-slate-500">
            <div>
              <div className="text-6xl">🎬</div>
              <p className="mt-4 font-semibold">הסרטון שלכם יופיע כאן</p>
              <p className="mt-1 text-sm">כתבו מה תרצו ולחצו &quot;יצירת סרטון&quot;.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
