import { Suspense } from "react";
import { AuthRedirect } from "@/components/AuthRedirect";
import { AuthCard, Shell } from "@/components/nearme";
import { SignUpForm } from "./SignUpForm";

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  return (
    <Shell>
      <Suspense>
        <AuthRedirect searchParams={searchParams as Promise<{ add?: string }>} />
      </Suspense>
      <AuthCard title="יוצרים חשבון" subtitle="שתי דקות ואתם בפנים. קודם בוחרים מי אתם.">
        <SignUpForm />
      </AuthCard>
    </Shell>
  );
}
