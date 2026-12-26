import Link from "next/link";
import { btnGhost, btnPrimary, NearMeLogo, Shell } from "@/components/nearme";

export default function NotFound() {
  return (
    <Shell>
      <main id="main" className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <NearMeLogo />
        <p aria-hidden className="mt-10 text-6xl">🧭</p>
        <h1 className="mt-4 text-3xl font-extrabold">לא מצאנו את העמוד הזה</h1>
        <p className="mt-3 max-w-md text-lg text-slate-500">אולי הקישור ישן, או שמה שחיפשתם כבר לא מוצג באתר.</p>
        <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <Link href="/search" className={`${btnPrimary} flex-1`}>לחיפוש</Link>
          <Link href="/home" className={`${btnGhost} flex-1`}>לדף הבית</Link>
        </div>
      </main>
    </Shell>
  );
}
