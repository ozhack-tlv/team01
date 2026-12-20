// Hebrew wording that depends on gender.

export type Gender = "male" | "female";
export const isGender = (v: string): v is Gender => v === "male" || v === "female";

// Resolves "מסביר/ה", "אוהב/ת", "דייק/ית" to the right form.
// male: the part before "/", female: the part before "/" plus the ending after it.
// A final letter becomes a regular letter when something is appended after it (הצטרף + ה = הצטרפה).
const FINALS: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const unfinal = (w: string) => w.slice(0, -1) + (FINALS[w.slice(-1)] ?? w.slice(-1));

export function g(text: string, gender: Gender | null | undefined): string {
  return text.replace(/([֐-׿]+)\/([֐-׿]+)/g, (_m, left: string, right: string) =>
    gender === "female" ? unfinal(left) + right : left,
  );
}

// Job title per category, in the right gender: [male, female]
export const roleTitles: Record<string, [string, string]> = {
  teachers: ["מורה פרטי", "מורה פרטית"],
  sports: ["מאמן ספורט", "מאמנת ספורט"],
  music: ["מורה למוזיקה", "מורה למוזיקה"],
  languages: ["מורה לשפות", "מורה לשפות"],
  programming: ["מתכנת", "מתכנתת"],
  design: ["מעצב גרפי", "מעצבת גרפית"],
  photo: ["צלם", "צלמת"],
  video: ["עורך וידאו", "עורכת וידאו"],
  babysitting: ["בייביסיטר", "בייביסיטר"],
  dogs: ["מטייל כלבים", "מטיילת כלבים"],
  gardening: ["גנן", "גננת"],
  cleaning: ["מנקה", "מנקה"],
  home: ["עוזר בבית", "עוזרת בבית"],
  teenjobs: ["נער עובד", "נערה עובדת"],
  volunteering: ["מתנדב", "מתנדבת"],
  fitness: ["מאמן כושר", "מאמנת כושר"],
  arts: ["מורה לאומנות", "מורה לאומנות"],
  business: ["יועץ עסקי", "יועצת עסקית"],
  tech: ["טכנאי", "טכנאית"],
  driving: ["מורה לנהיגה", "מורה לנהיגה"],
  other: ["נותן שירות", "נותנת שירות"],
};

export const roleTitle = (category: string, gender: Gender | null | undefined) =>
  (roleTitles[category] ?? roleTitles.other)[gender === "female" ? 1 : 0];
