import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { isBusiness } from "@/lib/jobs";
import { NewJobForm } from "../forms";

export default function NewJobPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content />
      </Suspense>
    </Shell>
  );
}

async function Content() {
  const user = await requireUser();
  if (!(await isBusiness(user.id))) redirect("/home");
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold">מודעת דרושים חדשה</h1>
        <p className="mt-2 text-slate-500">כתבו מה אתם מחפשים. אתם קובעים את גיל המינימום ואת השכר.</p>
        <div className="mt-8"><NewJobForm /></div>
      </main>
    </>
  );
}
