"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ensureAccountAction } from "@/app/auth-actions";

export const TAB_KEY = "nm_uid";

// Every browser window remembers which account it is (sessionStorage is per window).
// Whenever the window is shown or focused it makes sure the session cookie matches,
// so two windows of the same browser can be two different users.
export function TabIdentity({ userId }: { userId: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!sessionStorage.getItem(TAB_KEY)) sessionStorage.setItem(TAB_KEY, String(userId));
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const mine = Number(sessionStorage.getItem(TAB_KEY));
      if (!mine) return;
      const res = await ensureAccountAction(mine);
      if (res === "changed") router.refresh();
      if (res === "invalid") sessionStorage.setItem(TAB_KEY, String(userId));
    };
    check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [userId, router]);
  return null;
}
