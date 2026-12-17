// Rough distances between Israeli cities, so customers can filter by "how far".
// City-level accuracy only (center of the city); the same neighborhood counts as very close.

const cities: Record<string, [number, number]> = {
  "תל אביב": [32.0853, 34.7818],
  "תל אביב יפו": [32.0853, 34.7818],
  "רמת גן": [32.0684, 34.8248],
  "גבעתיים": [32.0722, 34.8112],
  "בני ברק": [32.0834, 34.8344],
  "בת ים": [32.0231, 34.7503],
  "חולון": [32.0158, 34.7874],
  "הרצליה": [32.1663, 34.8436],
  "רמת השרון": [32.1461, 34.8394],
  "פתח תקווה": [32.0841, 34.8878],
  "קריית אונו": [32.0639, 34.8553],
  "אור יהודה": [32.0292, 34.8567],
  "יהוד": [32.0336, 34.8914],
  "ראשון לציון": [31.973, 34.7925],
  "נס ציונה": [31.9293, 34.7987],
  "רחובות": [31.8928, 34.8113],
  "לוד": [31.9516, 34.8955],
  "רמלה": [31.9293, 34.8656],
  "מודיעין": [31.8969, 35.0104],
  "כפר סבא": [32.1751, 34.9066],
  "רעננה": [32.1848, 34.8713],
  "הוד השרון": [32.1506, 34.8889],
  "נתניה": [32.3215, 34.8532],
  "אשדוד": [31.8044, 34.6553],
  "אשקלון": [31.6688, 34.5743],
  "ירושלים": [31.7683, 35.2137],
  "חיפה": [32.794, 34.9896],
  "באר שבע": [31.253, 34.7915],
};

const norm = (s: string) => s.replace(/["'׳״]/g, "").replace(/[-–]/g, " ").replace(/\s+/g, " ").trim();

// Distance in km, or null when a city is unknown.
export function distanceKm(aCity: string, aHood: string, bCity: string, bHood: string): number | null {
  const a = norm(aCity);
  const b = norm(bCity);
  if (!a || !b) return null;
  if (a === b) return norm(aHood) && norm(aHood) === norm(bHood) ? 0.5 : 3;
  const p = cities[a];
  const q = cities[b];
  if (!p || !q) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(q[0] - p[0]);
  const dLon = rad(q[1] - p[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(p[0])) * Math.cos(rad(q[0])) * Math.sin(dLon / 2) ** 2;
  return Math.max(1, Math.round(2 * 6371 * Math.asin(Math.sqrt(h))));
}

export const kmLabel = (km: number) => (km <= 0.5 ? "באותה שכונה" : km <= 3 ? "באותה עיר" : `${km} ק״מ ממכם`);

// Map position of a provider: the city center plus a small stable offset per provider (no exact addresses).
export function coordsOf(city: string, id: number): [number, number] | null {
  const c = cities[norm(city)];
  if (!c) return null;
  const a = (id * 2654435761) % 360;
  const r = 0.004 + (((id * 40503) % 100) / 100) * 0.014;
  return [c[0] + Math.sin((a * Math.PI) / 180) * r, c[1] + Math.cos((a * Math.PI) / 180) * r * 1.2];
}

export function cityCenter(city: string): [number, number] | null {
  return cities[norm(city)] ?? null;
}
