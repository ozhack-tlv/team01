import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NearMeLogo, Shell } from "@/components/nearme";
import { getCurrentUser } from "@/lib/auth";
import { Survey } from "./Survey";

export default function OnboardingPage() {
  return (
    <Shell>
      <header className="flex justify-center px-6 pt-8">
        <NearMeLogo />
      </header>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <SurveyLoader />
      </Suspense>
    </Shell>
  );
}

async function SurveyLoader() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (user.onboarded) redirect("/home");
  return <Survey role={user.role} firstName={user.firstName} />;
}
