// Israeli youth minimum wage per hour (Youth Employment / Minimum Wage law), valid from 1 April 2026.
// Adult minimum 35.40; youth is a percentage of it. UPDATE THESE EVERY APRIL.
// General information only, not legal advice.
export const WAGE_VALID_FROM = "1.4.2026";
export const EXTRA_OVER_MINIMUM = 2; // on NearMe+ a job must pay at least the legal minimum + 2 ₪

// Legal minimum hourly pay for a worker of this age (the age band the worker is in).
export function legalMinimum(age: number): number {
  if (age >= 18) return 35.4;
  if (age === 17) return 30.92; // 83%
  if (age === 16) return 27.94; // 75%
  return 26.07; // under 16: 70%
}

// Lowest pay a business may offer on NearMe+ for a job open from this age: legal minimum + 2, rounded up.
export const minimumPayFor = (minAge: number) => Math.ceil(legalMinimum(minAge) + EXTRA_OVER_MINIMUM);
