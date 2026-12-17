import type { BookingRow } from "@/lib/bookings";
import { categoryById, dayNameOf, str } from "@/lib/survey";

// An automatic, rule-based summary of a finished lesson (no external AI service).
export function lessonSummary(b: BookingRow, role: "customer" | "provider"): string {
  const cat = categoryById(str(b.providerAnswers, "profession"));
  const topic = cat ? cat.label : "שירות";
  const who = role === "customer" ? `עם ${b.providerName}` : `עם ${b.customerName}`;
  const parts = [`ביום ${dayNameOf(b.date)} בשעה ${b.slot} התקיים מפגש ${who} בתחום ${topic}.`];
  if (b.note) parts.push(`נושא הבקשה היה: "${b.note}".`);
  parts.push(b.paid ? "התשלום הושלם." : "התשלום עדיין לא הושלם.");
  parts.push(
    b.hasReview
      ? "נכתבה ביקורת, תודה על המשוב!"
      : role === "customer"
        ? "כדאי לכתוב ביקורת כדי לעזור לאחרים לבחור."
        : "אפשר להמשיך עם שיעורי בית כדי לשמור על רצף למידה.",
  );
  return parts.join(" ");
}
