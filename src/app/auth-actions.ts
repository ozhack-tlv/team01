"use server";

import { redirect } from "next/navigation";
import { createSession, destroyOtherSessions, destroySession, getCurrentUser, switchToAccount, ensureAccount, hashPassword, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isGender } from "@/lib/gender";
import { clearFailures, recordFailure, tooManyAttempts } from "@/lib/loginLimit";

export type FormState = { error?: string; values?: Record<string, string> };

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    role: clean(formData.get("role"), 20),
    gender: clean(formData.get("gender"), 10),
    first_name: clean(formData.get("first_name"), 40),
    last_name: clean(formData.get("last_name"), 40),
    username: clean(formData.get("username"), 20),
    email: clean(formData.get("email"), 120).toLowerCase(),
  };
  const password = String(formData.get("password") ?? "");

  if (values.role !== "customer" && values.role !== "provider") {
    return { error: "בחרו אם אתם לקוחות או נותני שירות", values };
  }
  if (!isGender(values.gender)) return { error: "בחרו אם אתם זכר או נקבה", values };
  if (!values.first_name || !values.last_name) return { error: "מלאו שם פרטי ושם משפחה", values };
  if (!/^[A-Za-z0-9_.]{3,20}$/.test(values.username)) {
    return { error: "שם משתמש: 3 עד 20 תווים באנגלית, ספרות, נקודה או קו תחתון", values };
  }
  if (!/^\S+@\S+\.\S+$/.test(values.email)) return { error: "כתובת האימייל לא נראית תקינה", values };
  // Reserved for the presentation accounts of the admin page.
  if (/^show_/i.test(values.username)) return { error: "שם משתמש לא יכול להתחיל ב-show_", values };
  if (values.email.endsWith(".invalid")) return { error: "כתובת האימייל לא נראית תקינה", values };
  if (password.length < 6) return { error: "הסיסמה צריכה להיות באורך 6 תווים לפחות", values };
  if (formData.get("terms") !== "on") return { error: "צריך לאשר את תנאי השימוש והפרטיות", values };

  try {
    const taken = await sql`
      select 1 from users where lower(username) = ${values.username.toLowerCase()} or lower(email) = ${values.email} limit 1`;
    if (taken.length) return { error: "שם המשתמש או האימייל כבר בשימוש", values };

    const hash = await hashPassword(password);
    const rows = await sql`
      insert into users (first_name, last_name, username, email, password_hash, role, gender, terms_accepted_at)
      values (${values.first_name}, ${values.last_name}, ${values.username}, ${values.email}, ${hash}, ${values.role}, ${values.gender}, now())
      returning id`;
    await createSession(Number(rows[0].id));
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע, או ששם המשתמש כבר תפוס. נסו שוב", values };
  }
  redirect("/onboarding");
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const login = clean(formData.get("login"), 120).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const values = { login };
  if (!login || !password) return { error: "מלאו אימייל או שם משתמש וסיסמה", values };

  let userId: number;
  try {
    if (await tooManyAttempts(login)) return { error: "יותר מדי ניסיונות. חכו 15 דקות ונסו שוב, או לחצו על שכחתי סיסמה", values };
    const rows = await sql`
      select id, password_hash, suspended from users
      where lower(email) = ${login} or lower(username) = ${login} limit 1`;
    const user = rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      await recordFailure(login);
      return { error: "הפרטים לא נכונים. נסו שוב", values };
    }
    if (user.suspended) return { error: "החשבון הושעה. אפשר לפנות לצוות האתר", values };
    userId = Number(user.id);
    await clearFailures(login);
    await createSession(userId);
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע. בדקו את האינטרנט ונסו שוב", values };
  }
  redirect("/home");
}

export async function signOut() {
  await destroySession();
  redirect("/");
}

export async function switchAccount(id: number) {
  await switchToAccount(id);
  redirect("/home");
}

export async function ensureAccountAction(id: number) {
  return ensureAccount(id);
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 8) return { error: "הסיסמה החדשה צריכה להכיל לפחות 8 תווים" };
  try {
    const row = (await sql`select password_hash from users where id = ${user.id}`)[0];
    if (!row || !(await verifyPassword(current, row.password_hash))) return { error: "הסיסמה הנוכחית לא נכונה" };
    await sql`update users set password_hash = ${await hashPassword(next)} where id = ${user.id}`;
    await destroyOtherSessions(user.id);
  } catch {
    return { error: "אין חיבור למסד הנתונים כרגע. נסו שוב" };
  }
  return { values: { done: "1" } };
}
