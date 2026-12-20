"use client";

import { useState, useTransition } from "react";
import { btnGhost, btnPrimary, inputClass } from "@/components/nearme";
import { categoryById, stepsFor, type Answers, type Question, type Role } from "@/lib/survey";
import { saveSurvey } from "./actions";

const isEmpty = (v: string | string[] | undefined) => (Array.isArray(v) ? v.length === 0 : !v || !v.trim());

function missingRequired(questions: Question[], answers: Answers): string | null {
  for (const q of questions) {
    const v = answers[q.id];
    if (q.required && isEmpty(v)) return "יש למלא את כל השאלות המסומנות בכוכבית";
    if (q.type === "number" && !isEmpty(v)) {
      const n = Number(v);
      if (Number.isNaN(n) || (q.min !== undefined && n < q.min) || (q.max !== undefined && n > q.max)) {
        return `הערך ב"${q.label}" לא נראה תקין`;
      }
    }
  }
  return null;
}

export function Survey({ role, firstName }: { role: Role; firstName: string }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const steps = stepsFor(role, answers);
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;
  const progress = Math.round(((index + 1) / steps.length) * 100);

  const set = (id: string, value: string | string[]) => {
    setError(null);
    setAnswers((a) => ({ ...a, [id]: value }));
  };

  const toggle = (id: string, option: string) => {
    setError(null);
    setAnswers((a) => {
      const cur = Array.isArray(a[id]) ? (a[id] as string[]) : [];
      return { ...a, [id]: cur.includes(option) ? cur.filter((o) => o !== option) : [...cur, option] };
    });
  };

  const next = () => {
    const problem = missingRequired(step.questions, answers);
    if (problem) return setError(problem);
    if (!last) {
      setIndex(index + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    start(async () => {
      try {
        await saveSurvey(JSON.stringify(answers));
      } catch (e) {
        // A redirect after saving is not a failure.
        if (String((e as { digest?: string })?.digest ?? "").startsWith("NEXT_REDIRECT")) return;
        setError("משהו השתבש בשמירה. נסו שוב");
      }
    });
  };

  const chip = (selected: boolean) =>
    `rounded-full border-2 px-4 py-2.5 text-base font-medium transition ${
      selected
        ? "border-violet-500 bg-violet-600 text-white shadow-md shadow-violet-500/25"
        : "border-slate-200 bg-white text-slate-700 hover:border-violet-300"
    }`;

  const renderQuestion = (q: Question) => {
    const value = answers[q.id];
    if (q.type === "single" || q.type === "multi") {
      const isCategoryList = q.id === "categories" || q.id === "profession";
      return (
        <div className="flex flex-wrap gap-2.5">
          {q.options?.map((o) => {
            const selected = q.type === "multi" ? Array.isArray(value) && value.includes(o) : value === o;
            const cat = isCategoryList ? categoryById(o) : undefined;
            return (
              <button
                key={o}
                type="button"
                aria-pressed={selected}
                onClick={() => (q.type === "multi" ? toggle(q.id, o) : set(q.id, o))}
                className={chip(selected)}
              >
                {cat ? `${cat.emoji} ${cat.label}` : o}
              </button>
            );
          })}
        </div>
      );
    }
    if (q.type === "textarea") {
      return (
        <textarea
          rows={4}
          maxLength={600}
          value={typeof value === "string" ? value : ""}
          placeholder={q.placeholder}
          onChange={(e) => set(q.id, e.target.value)}
          className={`${inputClass} resize-none`}
        />
      );
    }
    return (
      <input
        type={q.type}
        inputMode={q.type === "number" ? "numeric" : q.type === "tel" ? "tel" : undefined}
        min={q.min}
        max={q.max}
        maxLength={120}
        dir={q.type === "text" ? undefined : "ltr"}
        value={typeof value === "string" ? value : ""}
        placeholder={q.placeholder}
        onChange={(e) => set(q.id, e.target.value)}
        className={`${inputClass} ${q.type === "text" ? "" : "text-start"}`}
      />
    );
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-8">
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-500">
          <span>
            {index === 0 ? `היי ${firstName}, בואו נכיר` : `שלב ${index + 1} מתוך ${steps.length}`}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <section key={step.id} className="animate-fade-up rounded-3xl border border-white bg-white/85 p-6 shadow-2xl shadow-violet-500/10 backdrop-blur sm:p-10">
        <div className="text-5xl">{step.emoji}</div>
        <h2 className="mt-4 text-3xl font-extrabold">{step.title}</h2>
        {step.subtitle && <p className="mt-2 text-slate-500">{step.subtitle}</p>}

        <div className="mt-8 flex flex-col gap-7">
          {step.questions.map((q) => (
            <div key={q.id} className="flex flex-col gap-3">
              <label className="font-semibold text-slate-800">
                {q.label}
                {q.required && <span className="ms-1 text-fuchsia-600">*</span>}
              </label>
              {renderQuestion(q)}
            </div>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-10 flex gap-3">
          {index > 0 && (
            <button type="button" onClick={() => { setError(null); setIndex(index - 1); }} className={`${btnGhost} px-6`}>
              חזרה
            </button>
          )}
          <button type="button" onClick={next} disabled={pending} className={`${btnPrimary} flex-1`}>
            {pending ? "שומרים..." : last ? "סיום והתחלה 🎉" : "הבא"}
          </button>
        </div>
      </section>
    </div>
  );
}
