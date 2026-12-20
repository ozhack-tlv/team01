"use client";

import { useActionState } from "react";
import { resetPassword, type TempPasswordState } from "./actions";

export function ResetButton({ resetId }: { resetId: number }) {
  const [state, action, pending] = useActionState<TempPasswordState, FormData>(resetPassword, {});
  if (state.password) {
    return (
      <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
        סיסמה זמנית (מוצגת פעם אחת): <span dir="ltr" className="select-all rounded bg-white px-2 py-0.5 font-mono text-base">{state.password}</span>
      </p>
    );
  }
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="resetId" value={resetId} />
      <button disabled={pending} className="rounded-xl bg-violet-600 px-3 py-1.5 text-sm font-semibold text-white">{pending ? "יוצר..." : "יצירת סיסמה זמנית"}</button>
      {state.error && <span className="text-sm text-rose-600">{state.error}</span>}
    </form>
  );
}
