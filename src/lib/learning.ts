// Learning tracks: a rule-based plan (no AI service) built from the goal, the number of weeks and the field.
export const learningCategories = ["teachers", "languages", "music", "programming", "design", "photo", "video", "sports", "fitness", "arts", "driving", "business"] as const;

// What "practice" means in each field, used to word the milestones.
const flavor: Record<string, { skill: string; practice: string; test: string }> = {
  teachers: { skill: "החומר", practice: "פתרון תרגילים", test: "מבחן ניסיון" },
  languages: { skill: "אוצר המילים והדקדוק", practice: "שיחה חופשית", test: "שיחה מסכמת" },
  music: { skill: "הנגינה", practice: "ניגון קטעים", test: "הופעה קטנה בפני חברים" },
  programming: { skill: "יסודות התכנות", practice: "כתיבת קוד", test: "פרויקט מסכם" },
  design: { skill: "עקרונות העיצוב", practice: "עיצוב עבודות", test: "תיק עבודות קטן" },
  photo: { skill: "הצילום והתאורה", practice: "יציאה לצלם", test: "סט תמונות מסכם" },
  video: { skill: "כלי העריכה", practice: "עריכת קטעים", test: "סרטון מסכם" },
  sports: { skill: "הטכניקה", practice: "אימונים", test: "משחק או מבחן כושר" },
  fitness: { skill: "תרגילי הבסיס", practice: "אימונים", test: "מדידת התקדמות" },
  arts: { skill: "הטכניקות", practice: "יצירה", test: "עבודה מסכמת" },
  driving: { skill: "שליטה ברכב", practice: "נהיגה בדרכים", test: "טסט ניסיון" },
  business: { skill: "יסודות העסק", practice: "בניית תוכנית", test: "הצגת הרעיון" },
};

export type PlannedStep = { week: number; title: string };

export function buildPlan(category: string, goal: string, weeks: number, perWeek: number): PlannedStep[] {
  const f = flavor[category] ?? flavor.teachers;
  const steps: PlannedStep[] = [{ week: 1, title: `שיעור היכרות: מגדירים רמה ומטרה (${goal})` }];
  const middle = weeks - 2; // weeks between the first and the last
  for (let w = 1; w <= weeks; w++) {
    if (w === 1) steps.push({ week: 1, title: `בונים תוכנית: ${perWeek} שיעורים בשבוע` });
    else if (w === weeks) {
      steps.push({ week: w, title: `חזרה אחרונה על ${f.skill}` });
      steps.push({ week: w, title: `${f.test} 🎯` });
      steps.push({ week: w, title: "סיכום: מה למדנו ומה הלאה" });
    } else {
      const options = [`בונים יסודות: ${f.skill}`, `${f.practice} יחד עם המדריך/ה`, `${f.practice} בקצב מהיר יותר`, `מעמיקים ומתקדמים: ${f.skill}`];
      steps.push({ week: w, title: options[Math.min(3, Math.floor(((w - 2) / Math.max(1, middle)) * 4))] });
      if (w % 2 === 0) steps.push({ week: w, title: `${f.practice}: מטלה אחת לבד בבית` });
    }
  }
  return steps;
}
