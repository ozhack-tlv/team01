// Demo businesses and job ads so the jobs board is not empty. Safe to run again (skips if demo businesses exist).
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const KIND = "עסק שמחפש עובדים";
const existing = await sql.query("select count(*)::int as n from users where username like 'bizdemo_%'");
if (existing[0].n > 0) {
  console.log("demo businesses already exist");
  process.exit(0);
}
const biz = [
  { u: "bizdemo_1", first: "פיצוציה", last: "של שמעון", name: "הפיצוציה של שמעון", type: "קיוסק / מכולת", city: "תל אביב", hood: "נווה צדק", address: "שבזי 12", phone: "03-5551234", bio: "פיצוציה שכונתית עם אווירה טובה. מחפשים נערים ונערות חרוצים לעבודה אחרי הלימודים.", verified: true,
    jobs: [["קופאי/ת", 16, 34, "א׳-ה׳", "16:00-21:00", 2, "עבודה בקופה, סידור מדפים ושירות לקוחות. לא צריך ניסיון, נדריך אתכם."], ["עובד/ת סופי שבוע", 17, 38, "שישי-שבת", "10:00-18:00", 1, "משמרות סוף שבוע, אפשר לשלב עם הלימודים."]] },
  { u: "bizdemo_2", first: "קפה", last: "אלנבי", name: "קפה אלנבי", type: "קפה / מסעדה", city: "תל אביב", hood: "לב העיר", address: "אלנבי 80", phone: "03-5552345", bio: "בית קפה צעיר ופעיל במרכז העיר. צוות כיפי וטיפים טובים.", verified: true,
    jobs: [["מלצר/ית", 17, 40, "א׳-ו׳", "17:00-23:00", 3, "הגשה לשולחנות, עבודה בצוות. טיפים מעבר לשכר."], ["עוזר/ת מטבח", 16, 36, "א׳-ה׳", "15:00-20:00", 1, "הכנות, ניקיון וסיוע לטבח."]] },
  { u: "bizdemo_3", first: "חנות", last: "הספורט", name: "ספורט פלוס", type: "חנות", city: "רמת גן", hood: "מרכז", address: "ז׳בוטינסקי 45", phone: "03-5553456", bio: "חנות בגדי ספורט וציוד. מחפשים מוכרים צעירים שאוהבים ספורט.", verified: false,
    jobs: [["מוכר/ת בחנות", 16, 35, "ב׳, ד׳, ו׳", "14:00-19:00", 2, "שירות ללקוחות, סידור בגדים ומלאי."]] },
  { u: "bizdemo_4", first: "מועדון", last: "הקטנטנים", name: "מועדון הקטנטנים", type: "מועדון / פעילות לילדים", city: "תל אביב", hood: "יד אליהו", address: "לוינסקי 100", phone: "03-5554567", bio: "מועדון פעילות לילדים בגילאי 4-9. מחפשים מדריכים צעירים ואחראים.", verified: true,
    jobs: [["מדריך/ה לילדים", 16, 42, "א׳, ג׳, ה׳", "16:00-19:00", 2, "הדרכת קבוצות קטנות, משחקים ויצירה. חובה סבלנות ואחריות."]] },
  { u: "bizdemo_5", first: "משלוחי", last: "השכונה", name: "משלוחי השכונה", type: "אחר", city: "תל אביב", hood: "רמת אביב", address: "איינשטיין 30", phone: "03-5555678", bio: "שירות משלוחים מקומי באופניים חשמליים. עובדים בשעות גמישות.", verified: true,
    jobs: [["שליח/ה באופניים", 18, 45, "גמיש", "17:00-22:00", 3, "משלוחים בשכונה. נדרש רישיון לאופניים חשמליים ואחריות בדרך."]] },
];
for (const [i, b] of biz.entries()) {
  const a = { kind: KIND, bizName: b.name, bizType: b.type, city: b.city, neighborhood: b.hood, address: b.address, phone: b.phone, bio: b.bio };
  const u = await sql.query(
    `insert into users (first_name, last_name, username, email, password_hash, role, verified, is_demo, gender)
     values ($1, $2, $3, $4, '!', 'provider', $5, true, null) returning id`,
    [b.first, b.last, b.u, `${b.u}@demo.invalid`, b.verified],
  );
  const id = u[0].id;
  await sql.query("insert into profiles (user_id, answers) values ($1, $2::jsonb)", [id, JSON.stringify(a)]);
  for (const [title, minAge, pay, days, hours, openings, description] of b.jobs) {
    await sql.query(
      "insert into jobs (business_id, title, description, min_age, hourly_pay, days, hours, openings, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8, now() - ($9 || ' hours')::interval)",
      [id, title, description, minAge, pay, days, hours, openings, String(i * 7 + 2)],
    );
  }
}
console.log("seeded", biz.length, "businesses");
