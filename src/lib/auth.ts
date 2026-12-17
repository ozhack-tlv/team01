import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import type { Gender } from "@/lib/gender";

// Simple email+password login with a random session token in an httpOnly cookie.
// Passwords are stored as salted scrypt hashes; only a SHA-256 hash of the session
// token is stored in the database.

const COOKIE = "nearme_session";
const SESSION_DAYS = 30;

export type Role = "customer" | "provider";

export type CurrentUser = {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: Role;
  gender: Gender | null;
  onboarded: boolean;
};

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${tokenHash(token)}, ${userId}, ${expires.toISOString()})`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${tokenHash(token)}`;
  store.delete(COOKIE);
}

// For pages that need a signed-in user who finished the onboarding survey.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (!user.onboarded) redirect("/onboarding");
  return user;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const rows = await sql`
    select u.id, u.first_name, u.last_name, u.username, u.email, u.role, u.gender,
           (p.user_id is not null) as onboarded
    from sessions s
    join users u on u.id = s.user_id
    left join profiles p on p.user_id = u.id
    where s.token_hash = ${tokenHash(token)} and s.expires_at > now()`;
  const r = rows[0];
  if (!r) return null;
  return {
    id: Number(r.id),
    firstName: r.first_name,
    lastName: r.last_name,
    username: r.username,
    email: r.email,
    role: r.role,
    gender: r.gender === "male" || r.gender === "female" ? r.gender : null,
    onboarded: Boolean(r.onboarded),
  };
}
