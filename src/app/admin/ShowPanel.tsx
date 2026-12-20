"use client";

import { useActionState } from "react";
import { deleteShow, loginAsShow, prepareShow, type ShowState } from "./actions";

export function ShowPanel({ existing }: { existing: { username: string; label: string }[] }) {
  const [state, action, pending] = useActionState<ShowState, FormData>(async () => prepareShow(), {});
  const list = existing.length ? existing : [];
  return (
    <div className="mt-3 rounded-3xl border border-white bg-white/85 p-5">
      <form action={action} className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white">{pending ? "מכין..." : list.length ? "איפוס חשבונות ההצגה" : "הכנת חשבונות להצגה"}</button>
        <span className="text-sm text-slate-500">יוצר תלמידה, מורה ועסק מאומת עם 2 משרות, עם סיסמאות חדשות. איפוס מוחק את כל מה שנעשה איתם.</span>
      </form>
      {state.accounts && (
        <ul className="mt-4 grid gap-2 text-sm">
          {state.accounts.map((a) => (
            <li key={a.username} className="rounded-xl bg-emerald-50 px-3 py-2">
              {a.label}: <span dir="ltr" className="select-all font-mono font-bold">{a.username}</span> / <span dir="ltr" className="select-all font-mono font-bold">{a.password}</span>
            </li>
          ))}
          <li className="text-xs text-slate-500">הסיסמאות מוצגות פעם אחת. כדי לעבור בין החשבונות בלי להקליד, השתמשו בכפתורי הכניסה למטה.</li>
        </ul>
      )}
      {(list.length > 0 || state.accounts) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {(state.accounts ?? list).map((a) => (
            <form key={a.username} action={loginAsShow} onSubmit={() => sessionStorage.removeItem("nm_uid")}>
              <input type="hidden" name="username" value={a.username} />
              <button className="rounded-xl bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white">כניסה כ: {a.label}</button>
            </form>
          ))}
          <form action={deleteShow}><button className="rounded-xl bg-rose-100 px-3 py-1.5 text-sm font-semibold text-rose-800">מחיקת חשבונות ההצגה</button></form>
        </div>
      )}
    </div>
  );
}
