// Match between a customer's survey answers and a provider (0-100) with human reasons.
// Plain rules, no AI: fast, predictable and explainable.
import { g, type Gender } from "@/lib/gender";
import { categoryById, list, str, type Answers } from "@/lib/survey";

export type Match = { percent: number; reasons: string[] };

// Customer question id -> provider question id, when they have different names.
const alias: Record<string, string> = {
  "teachers.level": "teachers.levels",
  "fitness.goal": "fitness.specialty",
  "gardening.need": "gardening.services",
  "cleaning.type": "cleaning.services",
  "teenjobs.job": "teenjobs.skills",
  "photo.event": "photo.types",
  "business.need": "business.expertise",
  "tech.problem": "tech.skills",
  "arts.type": "arts.techniques",
  "home.help": "home.help",
};

// Includes the old wording so customers who signed up earlier still work.
const maxBudget: Record<string, number> = {
  "עד 50 ₪": 50,
  "50 עד 100 ₪": 100,
  "100 עד 150 ₪": 150,
  "50–100 ₪": 100,
  "100–150 ₪": 150,
  "מעל 150 ₪": Infinity,
};

const asList = (v: string | string[] | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : []);

export function categoriesOf(customer: Answers): string[] {
  return list(customer, "categories");
}

export function matchFor(
  customer: Answers,
  provider: Answers,
  trust: { score: number },
  avgRating: number,
  reviewCount: number,
  gender: Gender | null = null,
): Match | null {
  const profession = str(provider, "profession");
  if (!categoriesOf(customer).includes(profession)) return null;

  const reasons: string[] = [];
  let score = 40;
  reasons.push(g(`מציע/ה ${categoryById(profession)?.label ?? "את התחום שבחרתם"}`, gender));

  // What exactly the customer needs inside the category (subjects, level, style...).
  const wanted = Object.keys(customer).filter((k) => k.startsWith(`${profession}.`));
  if (wanted.length) {
    let hit = 0;
    const hitLabels: string[] = [];
    for (const key of wanted) {
      const mine = asList(customer[key]);
      const theirs = asList(provider[alias[key] ?? key]);
      const common = mine.filter((m) => theirs.includes(m));
      if (common.length) {
        hit += common.length / mine.length;
        hitLabels.push(...common.slice(0, 2));
      }
    }
    score += Math.round((hit / wanted.length) * 25);
    if (hitLabels.length) reasons.push(g(`מתאים/ה למה שחיפשתם: ${[...new Set(hitLabels)].slice(0, 3).join(", ")}`, gender));
  } else {
    score += 10;
  }

  const price = Number(str(provider, "price"));
  const budget = maxBudget[str(customer, "budget")];
  if (budget === undefined) score += 5;
  else if (price <= budget) {
    score += 10;
    reasons.push("המחיר בתוך התקציב שלכם");
  }

  const cMode = str(customer, "mode");
  const pMode = str(provider, "mode");
  if (!cMode || cMode === "שניהם" || pMode === "שניהם" || cMode === pMode) score += 5;

  const city = str(customer, "city").trim();
  if (city && str(provider, "city").trim() === city) {
    score += 8;
    reasons.push(`באותה עיר (${city})`);
  }

  const cDays = list(customer, "days");
  if (cDays.some((d) => list(provider, "days").includes(d))) {
    score += 7;
    reasons.push(g("פנוי/ה בימים שמתאימים לכם", gender));
  }

  score += Math.round((trust.score / 100) * 3) + (reviewCount > 0 ? Math.round(((avgRating - 3) / 2) * 2) : 0);
  if (reviewCount > 0 && avgRating >= 4.5) reasons.push(`דירוג גבוה (${avgRating.toFixed(1)})`);

  return { percent: Math.max(50, Math.min(99, score)), reasons };
}
