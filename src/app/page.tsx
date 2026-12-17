import Link from "next/link";
import { Suspense } from "react";
import { AuthRedirect } from "@/components/AuthRedirect";
import { btnGhost, btnPrimary, NearMeLogo, Shell } from "@/components/nearme";

export default function Home() {
  return (
    <Shell>
      <Suspense>
        <AuthRedirect />
      </Suspense>
      <main id="main" className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="animate-fade-up">
          <NearMeLogo size="xl" />
        </div>
        <h1 className="mt-10 max-w-2xl animate-fade-up text-3xl font-bold leading-tight text-slate-800 [animation-delay:120ms] sm:text-5xl">
          ברוכים הבאים ל־<bdi dir="ltr">NearMe+</bdi>
        </h1>
        <p className="mt-5 max-w-xl animate-fade-up text-lg text-slate-500 [animation-delay:220ms] sm:text-xl">
          כל מי שאתם צריכים, במרחק הליכה. מורים, מאמנים ועוזרים מהשכונה שלכם, במקום אחד.
        </p>
        <div className="mt-10 flex w-full max-w-md animate-fade-up flex-col gap-4 [animation-delay:320ms] sm:flex-row">
          <Link href="/signin" className={`${btnGhost} flex-1`}>
            כניסה
          </Link>
          <Link href="/signup" className={`${btnPrimary} flex-1`}>
            הרשמה
          </Link>
        </div>
      </main>
    </Shell>
  );
}
