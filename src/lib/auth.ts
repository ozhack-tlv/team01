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
  isAdmin: boolean;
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
  const store = await cookies();
  store.set(COOKIE, token, cookieOptions(expires));
  // Remember every account used in this browser so the user can switch quickly.
  const u = (await sql`select first_name, role from users where id = ${userId}`)[0];
  const list = readAccounts(store.get(ACCOUNTS)?.value).filter((x) => x.id !== userId);
  list.push({ id: userId, t: token, n: String(u?.first_name ?? ""), r: u?.role === "provider" ? "provider" : "customer" });
  store.set(ACCOUNTS, JSON.stringify(list.slice(-5)), cookieOptions(expires));
}

const ACCOUNTS = "nearme_accounts";
type Saved = { id: number; t: string; n: string; r: Role };

function cookieOptions(expires: Date) {
  return { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", expires };
}

function readAccounts(raw: string | undefined): Saved[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v)
      ? v.filter((x) => x && typeof x.id === "number" && typeof x.t === "string").map((x) => ({ id: x.id, t: x.t, n: String(x.n ?? ""), r: x.r === "provider" ? "provider" : "customer" }) as Saved)
      : [];
  } catch {
    return [];
  }
}

// Other accounts saved in this browser (without tokens), for the switch menu.
export async function otherAccounts(currentId: number) {
  const list = readAccounts((await cookies()).get(ACCOUNTS)?.value);
  return list.filter((x) => x.id !== currentId).map((x) => ({ id: x.id, name: x.n, role: x.r }));
}

export async function switchToAccount(id: number): Promise<boolean> {
  const store = await cookies();
  const saved = readAccounts(store.get(ACCOUNTS)?.value).find((x) => x.id === id);
  if (!saved) return false;
  const rows = await sql`select expires_at from sessions where token_hash = ${tokenHash(saved.t)} and expires_at > now()`;
  if (!rows[0]) return false;
  store.set(COOKIE, saved.t, cookieOptions(new Date(rows[0].expires_at)));
  return true;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${tokenHash(token)}`;
  store.delete(COOKIE);
  const rest = readAccounts(store.get(ACCOUNTS)?.value).filter((x) => x.t !== token);
  if (rest.length) store.set(ACCOUNTS, JSON.stringify(rest), cookieOptions(new Date(Date.now() + SESSION_DAYS * 864e5)));
  else store.delete(ACCOUNTS);
}

// After a password change: signs the user out of every other browser and device.
export async function destroyOtherSessions(userId: number) {
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await sql`delete from sessions where user_id = ${userId} and token_hash <> ${tokenHash(token)}`;
}

// For pages that need a signed-in user who finished the onboarding survey.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (!user.onboarded) redirect("/onboarding");
  return user;
}

// The signed-in user of one browser window: the window says which saved account it is
// (header x-nm-uid), so two windows of one browser can be two different users.
export async function getUserForRequest(req: Request): Promise<CurrentUser | null> {
  const uid = Number(req.headers.get("x-nm-uid"));
  if (Number.isSafeInteger(uid) && uid > 0) {
    const saved = readAccounts((await cookies()).get(ACCOUNTS)?.value).find((x) => x.id === uid);
    if (saved) {
      const u = await userByToken(saved.t);
      if (u) return u;
    }
  }
  return getCurrentUser();
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? userByToken(token) : null;
}

async function userByToken(token: string): Promise<CurrentUser | null> {
  const rows = await sql`
    select u.id, u.first_name, u.last_name, u.username, u.email, u.role, u.gender, u.is_admin,
           (p.user_id is not null) as onboarded
    from sessions s
    join users u on u.id = s.user_id
    left join profiles p on p.user_id = u.id
    where s.token_hash = ${tokenHash(token)} and s.expires_at > now() and not u.suspended`;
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
    isAdmin: Boolean(r.is_admin),
  };
}

// Per-window identity: a window asks to be the given account. Returns what happened.
export async function ensureAccount(id: number): Promise<"same" | "changed" | "invalid"> {
  const store = await cookies();
  const saved = readAccounts(store.get(ACCOUNTS)?.value).find((x) => x.id === id);
  if (!saved) return "invalid";
  if (store.get(COOKIE)?.value === saved.t) return "same";
  return (await switchToAccount(id)) ? "changed" : "invalid";
}
