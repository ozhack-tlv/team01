import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Renders nothing. Sends users who are already signed in to the right page.
export async function AuthRedirect({ searchParams }: { searchParams?: Promise<{ add?: string }> }) {
  if ((await searchParams)?.add) return null;
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    // database unreachable: show the public page anyway
  }
  if (user) redirect(user.onboarded ? "/home" : "/onboarding");
  return null;
}
