// Trust Score (0-100). Pure function, used on the server.
// Completed jobs 25 + ratings 30 + response rate 15 + verified identity 15 + profile completion 15.

export type TrustInput = {
  completedJobs: number;
  avgRating: number;
  reviewCount: number;
  answeredRequests: number;
  totalRequests: number;
  verified: boolean;
  completion: number; // 0..1
};

export type TrustPart = { key: string; label: string; value: number; max: number };
export type Trust = { score: number; level: string; parts: TrustPart[] };

export function computeTrust(i: TrustInput): Trust {
  const jobs = (Math.min(i.completedJobs, 10) / 10) * 25;
  // Ratings count fully only after 5 reviews, so one 5-star review can't give a perfect score.
  const ratings = i.reviewCount === 0 ? 0 : (i.avgRating / 5) * 30 * Math.min(1, i.reviewCount / 5);
  const response = i.totalRequests === 0 ? 7.5 : (i.answeredRequests / i.totalRequests) * 15;
  const verified = i.verified ? 15 : 0;
  const completion = Math.max(0, Math.min(1, i.completion)) * 15;

  const parts: TrustPart[] = [
    { key: "jobs", label: "שיעורים ועבודות שהושלמו", value: jobs, max: 25 },
    { key: "ratings", label: "דירוגים", value: ratings, max: 30 },
    { key: "response", label: "זמן תגובה", value: response, max: 15 },
    { key: "verified", label: "זהות מאומתת", value: verified, max: 15 },
    { key: "completion", label: "פרופיל מלא", value: completion, max: 15 },
  ];
  const score = Math.round(parts.reduce((s, p) => s + p.value, 0));
  const level = score >= 85 ? "מצוין" : score >= 70 ? "גבוה" : score >= 50 ? "טוב" : "מתחיל";
  return { score, level, parts };
}
