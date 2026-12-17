import { Suspense } from "react";
import { AuthRedirect } from "@/components/AuthRedirect";
import { AuthCard, Shell } from "@/components/nearme";
import { SignInForm } from "./SignInForm";

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <Shell>
      <Suspense>
        <AuthRedirect searchParams={searchParams as Promise<{ add?: string }>} />
      </Suspense>
      <AuthCard title="טוב לראות אתכם שוב" subtitle="היכנסו עם האימייל או שם המשתמש שלכם.">
        <SignInForm />
      </AuthCard>
    </Shell>
  );
}
