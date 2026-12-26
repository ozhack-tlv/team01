"use client";

import { useState } from "react";
import { reportUser } from "@/app/jobs/safety";

// "Report" link that opens a short form. The report goes to the admin page.
export function ReportUser({ userId, label, source }: { userId: number; label: string; source: string }) {
  const [done, setDone] = useState(false);
  if (done) return <p role="status" className="text-sm font-semibold text-emerald-700">✅ הדיווח נשלח לצוות האתר. תודה ששמרתם על כולם.</p>;
  return (
    <details className="text-sm">
      <summary className="w-fit cursor-pointer py-1.5 font-semibold text-slate-500 hover:text-rose-600">🚩 {label}</summary>
      <form
        action={async (fd) => {
          await reportUser(fd);
          setDone(true);
        }}
        className="mt-2 flex flex-col gap-2 sm:flex-row"
      >
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="source" value={source} />
        <input name="reason" maxLength={250} aria-label="מה קרה?" placeholder="מה קרה? (לא חובה)" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800" />
        <button className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white">שליחת דיווח</button>
      </form>
    </details>
  );
}
