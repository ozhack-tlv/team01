// Provider level and achievements, derived from existing numbers (no extra data).
import type { Provider } from "@/lib/providers";

export type Level = { name: string; emoji: string };

export function levelOf(completedJobs: number): Level {
  if (completedJobs >= 15) return { name: "מומחה", emoji: "👑" };
  if (completedJobs >= 8) return { name: "מקצוען", emoji: "🏆" };
  if (completedJobs >= 3) return { name: "מתקדם", emoji: "🚀" };
  return { name: "מתחיל", emoji: "🌱" };
}

export type Achievement = { emoji: string; label: string };

export function achievementsOf(p: Provider): Achievement[] {
  const list: Achievement[] = [];
  if (p.completedJobs >= 1) list.push({ emoji: "🎉", label: "שיעור ראשון הושלם" });
  if (p.completedJobs >= 5) list.push({ emoji: "💪", label: "5 שיעורים הושלמו" });
  if (p.completedJobs >= 10) list.push({ emoji: "🔥", label: "10 שיעורים הושלמו" });
  if (p.reviewCount >= 3 && p.avgRating >= 4.8) list.push({ emoji: "⭐", label: "דירוג 4.8 ומעלה" });
  if (p.verified) list.push({ emoji: "✅", label: "זהות מאומתת" });
  if (p.trust.score >= 85) list.push({ emoji: "🛡️", label: "ציון אמון מצוין" });
  if ((p.trust.parts.find((t) => t.key === "completion")?.value ?? 0) >= 14.5) list.push({ emoji: "📋", label: "פרופיל מלא" });
  return list;
}
