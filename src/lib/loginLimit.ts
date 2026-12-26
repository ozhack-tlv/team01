import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "@/lib/db";

// Slows down password guessing: too many failed sign-ins in 15 minutes are blocked for a while.
// A whole classroom shares one network address, so the limit per address is much higher
// than the limit for one account from one address.
const PER_ACCOUNT_AND_ADDRESS = 8;
const PER_ACCOUNT = 40;
const PER_ADDRESS = 100;

const hash = (v: string) => createHash("sha256").update(v).digest("hex");

async function keysFor(login: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return { both: hash(`both|${login}|${ip}`), account: hash(`account|${login}`), address: hash(`address|${ip}`) };
}

export async function tooManyAttempts(login: string): Promise<boolean> {
  const k = await keysFor(login);
  const r = (await sql`
    select count(*) filter (where key = ${k.both})::int as both,
           count(*) filter (where key = ${k.account})::int as account,
           count(*) filter (where key = ${k.address})::int as address
    from login_attempts
    where key in (${k.both}, ${k.account}, ${k.address}) and created_at > now() - interval '15 minutes'`)[0];
  return Number(r.both) >= PER_ACCOUNT_AND_ADDRESS || Number(r.account) >= PER_ACCOUNT || Number(r.address) >= PER_ADDRESS;
}

export async function recordFailure(login: string) {
  const k = await keysFor(login);
  await sql`insert into login_attempts (key) values (${k.both}), (${k.account}), (${k.address})`;
  await sql`delete from login_attempts where created_at < now() - interval '1 day'`;
}

export async function clearFailures(login: string) {
  const k = await keysFor(login);
  await sql`delete from login_attempts where key = ${k.both}`;
}
