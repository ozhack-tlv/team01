// Auto-reply of demo providers in the chat, so the chat feels alive in a demo.
// Rule-based: the reply always depends on what the customer wrote.
import { g, type Gender } from "@/lib/gender";
import { list, str, type Answers } from "@/lib/survey";

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

export function botReply(message: string, firstName: string, a: Answers, gender: Gender | null): string {
  if (a.kind === "עסק שמחפש עובדים") {
    const m = message.replace(/[?!.,]/g, " ");
    if (has(m, ["שכר", "כמה", "מרוויח", "לשעה", "משלמים"])) return "השכר מופיע בכל מודעה, ותמיד לפחות שכר המינימום לנוער ועוד. אחרי תקופה טובה אפשר גם להעלות 🙂";
    if (has(m, ["שעות", "ימים", "מתי", "משמרת", "משמרות"])) return "המשמרות אחרי הלימודים ובסופי שבוע, ואנחנו גמישים סביב מבחנים. הפרטים המדויקים כתובים במודעה.";
    if (has(m, ["ניסיון", "צריך לדעת", "מתאים"])) return "לא צריך ניסיון! מדריכים אתכם בשבוע הראשון. מה שחשוב זה אחריות וחיוך.";
    if (has(m, ["גיל", "בן", "בת"])) return "גיל המינימום נקבע בכל מודעה, ובאתר רואים רק משרות שמתאימות לגיל שלכם.";
    if (has(m, ["ראיון", "להתחיל", "להגיש", "מועמדות"])) return "מעולה! הגישו מועמדות במודעה ונקבע ראיון קצר בשיחת וידאו השבוע.";
    return "תודה שפנית! קיבלנו את ההודעה. נשמח לראות את המועמדות שלך במשרה ונחזור אליך בקרוב לתיאום ראיון קצר.";
  }
  const t = message.toLowerCase().replace(/[?!.,]/g, " ");
  const price = Number(str(a, "price")) || 0;
  const days = list(a, "days");
  const hours = str(a, "hours");
  const mode = str(a, "mode");
  const city = str(a, "city");

  if (has(t, ["מחיר", "כמה עולה", "עולה", "עלות", "תשלום", "כסף", "₪", "שקל"])) {
    return price
      ? `המחיר שלי הוא ${price} ש״ח לשעה. אם תרצו כמה שיעורים ברצף, אשמח לדבר על הנחה 🙂`
      : "השיעור הראשון אצלי בחינם, ואז נדבר על המשך. מתאים לכם?";
  }
  if (has(t, ["מתי", "פנוי", "פנויה", "זמין", "שעה", "תאריך", "יום", "מחר", "היום", "לקבוע", "שיעור"])) {
    const when = days.length ? `אני זמין/ה בימים ${days.join(", ")}${hours ? (/\d/.test(hours) ? ` בין השעות ${hours}` : `, בשעות ${hours}`) : ""}.` : "אני גמיש/ה בזמנים.";
    return g(`${when} אפשר לקבוע שיעור דרך הכפתור "הזמנת שירות" בפרופיל, ואני אאשר/י מהר 📅`, gender);
  }
  if (has(t, ["איפה", "מיקום", "כתובת", "אונליין", "זום", "פיזי", "מגיע", "מגיעה", "בבית"])) {
    return g(`${mode === "אונליין" ? "אני מלמד/ת אונליין, אז אפשר מכל מקום." : mode === "פיזי" ? `אני פוגש/ת פנים אל פנים${city ? ` באזור ${city}` : ""}.` : `אפשר גם אונליין וגם פנים אל פנים${city ? `, באזור ${city}` : ""}.`} מה נוח לכם?`, gender);
  }
  if (has(t, ["תודה", "מעולה", "סבבה", "אחלה", "מצוין"])) {
    return "בשמחה! אני כאן לכל שאלה נוספת 😊";
  }
  if (has(t, ["ניסיון", "ותק", "מי אתה", "מי את", "ספר", "ספרי", "על עצמך"])) {
    const exp = str(a, "experience");
    return g(`אני ${firstName}${exp ? `, עם ניסיון של ${exp}` : ""}. אשמח להכיר ולהבין מה אתם צריכים 🙂`, gender);
  }
  if (has(t, ["שלום", "היי", "הי ", "אהלן", "בוקר", "ערב", "מה נשמע"])) {
    return `היי! כאן ${firstName} 👋 איך אפשר לעזור?`;
  }
  return g("תודה על ההודעה! קיבלתי, ואחזור אליכם עם תשובה מפורטת בהקדם. בינתיים אפשר לראות בפרופיל את הזמנים הפנויים 🙂", gender);
}

// Short automatic reply when a customer sends a picture, file or voice message to a demo provider.
export function botAttachmentReply(kind: string, firstName: string, gender: Gender | null): string {
  const glad = gender === "female" ? "שמחה" : "שמח";
  if (kind === "image") return `תודה על התמונה! ראיתי אותה, ${glad} לעזור. מתי נוח לכם לקבוע שיעור?`;
  if (kind === "voice") return `שמעתי את ההודעה הקולית, תודה! אפשר לקבוע שיעור דרך כפתור ההזמנה בפרופיל שלי. ${firstName}`;
  return `קיבלתי את הקובץ, תודה! אעבור עליו ואחזור אליכם.`;
}
