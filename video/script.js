// The narration lines that were re-recorded. The wording avoids Hebrew words that can be read in two ways
// (feminine/masculine forms spelled the same), because the synthetic voice guesses wrong. Lines 3-7 are the first recording.
export const script = [
  { id: "0", who: "narrator", say: "נועה חולמת לנגן בהופעה של סוף השנה. יש לה שישה שבועות, ואין לה מורה." },
  { id: "1", who: "narrator", say: "כמה שאלות קצרות באתר, והיא מוצאת מישהו שמתאים לה: יובל, מורה לגיטרה. 94 אחוזי התאמה, שש דקות הליכה מהבית." },
  { id: "2", who: "narrator", say: "היא קוראת ביקורות, שולחת הודעה בצ'אט, וקובעת ליום שלישי." },
];
export const voices = { narrator: ["he-IL-HilaNeural", { rate: "+4%" }] };
export const plain = (s) => s.replace(/[\u0591-\u05C7]/g, "");
