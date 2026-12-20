"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ensureAccountAction } from "@/app/auth-actions";

// Pulls new messages every few seconds, so the chat feels live.
// Before each refresh the window makes sure the session cookie is its own user
// (another window of the same browser may be a different user).
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(async () => {
      // A window in the background does not refresh: it would flip the shared session cookie.
      if (!document.hasFocus()) return;
      const mine = Number(sessionStorage.getItem("nm_uid"));
      if (mine) await ensureAccountAction(mine).catch(() => {});
      router.refresh();
    }, 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
