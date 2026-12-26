"use client";

import { useState } from "react";

const nis = (n: number) => `₪${Math.round(n).toLocaleString("he-IL")}`;

// Shows a provider what they earn after the site's fee.
export function Calculator({ fee }: { fee: number }) {
  const [price, setPrice] = useState(90);
  const [lessons, setLessons] = useState(4);
  const gross = price * lessons * 4;
  return (
    <div className="rounded-[2rem] border border-white bg-white/85 p-6 shadow-xl shadow-violet-500/10 sm:p-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block font-semibold">
          <span className="flex justify-between"><span>מחיר לשיעור</span><span className="text-violet-700">₪{price}</span></span>
          <input type="range" min={30} max={250} step={5} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-3 h-8 w-full accent-violet-700" />
        </label>
        <label className="block font-semibold">
          <span className="flex justify-between"><span>שיעורים בשבוע</span><span className="text-violet-700">{lessons}</span></span>
          <input type="range" min={1} max={20} value={lessons} onChange={(e) => setLessons(Number(e.target.value))} className="mt-3 h-8 w-full accent-violet-700" />
        </label>
      </div>
      <dl aria-live="polite" className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-emerald-100 p-5">
          <dt className="font-semibold text-emerald-900">נשאר למורה בחודש</dt>
          <dd className="mt-1 text-4xl font-extrabold text-emerald-900">{nis(gross - gross * fee)}</dd>
        </div>
        <div className="rounded-2xl bg-violet-100 p-5">
          <dt className="font-semibold text-violet-900">עמלת האתר ({fee * 100}%)</dt>
          <dd className="mt-1 text-4xl font-extrabold text-violet-900">{nis(gross * fee)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-slate-500">חישוב לפי 4 שבועות בחודש.</p>
    </div>
  );
}
