"use client";

import Link from "next/link";
import { useEffect } from "react";
import { btnGhost, btnPrimary, NearMeLogo, Shell } from "@/components/nearme";

// Shown when a page fails to load, most often a short loss of the database connection.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Shell>
      <main id="main" className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <NearMeLogo />
        <p aria-hidden className="mt-10 text-6xl">🔌</p>
        <h1 className="mt-4 text-3xl font-extrabold">משהו השתבש לרגע</h1>
        <p role="alert" className="mt-3 max-w-md text-lg text-slate-500">כנראה החיבור נקטע. בדרך כלל ניסיון נוסף פותר את זה.</p>
        <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <button onClick={() => retry()} className={`${btnPrimary} flex-1`}>לנסות שוב</button>
          <Link href="/home" className={`${btnGhost} flex-1`}>לדף הבית</Link>
        </div>
      </main>
    </Shell>
  );
}
