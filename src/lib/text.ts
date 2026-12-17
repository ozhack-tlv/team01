// Display helpers for Hebrew text that contains numbers.

// In right-to-left text a range like "50–100" can be shown backwards ("100–50").
// Wrapping each numeric range in left-to-right marks (U+200E) keeps it in the right order.
export const ltr = (s: string) => s.replace(/(\d+(?:\s?[–-]\s?\d+)+)/g, "‎$1‎");
