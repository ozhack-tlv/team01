"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Pulls new messages every few seconds, so the chat feels live.
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
