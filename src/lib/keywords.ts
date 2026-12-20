// Picks the most common meaningful words of a call transcript (Hebrew), for the automatic summary.
const STOP = new Set(
  "את של על אל עם הוא היא הם הן אני אתה את אנחנו אתם זה זאת זו אבל או גם כי אם לא כן מה מי איך למה מתי איפה כמו רק עוד כל יש אין היה היו להיות הזה הזאת האלה אותו אותה שלי שלך שלו שלה שלנו בסדר טוב אוקיי רגע בעצם בעצם ממש מאוד קצת כבר אז עכשיו פה שם אפשר צריך רוצה רוצים יכול יכולה תודה שלום היי".split(" "),
);

export function topKeywords(transcript: string, n = 5): string[] {
  const counts = new Map<string, number>();
  for (const raw of transcript.split(/[^\p{L}\p{N}]+/u)) {
    const w = raw.trim();
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, n)
    .map(([w]) => w);
}
