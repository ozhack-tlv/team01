import { Suspense } from "react";
import { AuthRedirect } from "@/components/AuthRedirect";
import { AuthCard, Shell } from "@/components/nearme";
import { SignInForm } from "./SignInForm";

export default function SignInPage() {
  return (
    <Shell>
      <Suspense>
        <AuthRedirect />
      </Suspense>
      <AuthCard title="טוב לראות אתכם שוב" subtitle="היכנסו עם האימייל או שם המשתמש שלכם.">
        <SignInForm />
      </AuthCard>
    </Shell>
  );
}
