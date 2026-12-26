import { getUserForRequest } from "@/lib/auth";
import { mayContact } from "@/lib/jobs";
import { sql } from "@/lib/db";
import { botReply } from "@/lib/bot";
import { g } from "@/lib/gender";
import type { Answers } from "@/lib/survey";
import { topKeywords } from "@/lib/keywords";

// Video call signaling. Messages are exchanged through the database (polling), because
// serverless hosting has no long-lived connections. The media itself goes peer to peer.

const noStore = { "Cache-Control": "no-store" };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: noStore });

// A call that rang for more than 45 seconds is missed.
async function expireOld() {
  const rows = await sql`
    update calls set status = 'missed', ended_at = now()
    where status = 'ringing' and created_at < now() - interval '45 seconds'
    returning caller_id, callee_id`;
  for (const r of rows) {
    await sql`insert into messages (sender_id, receiver_id, body) values (${r.caller_id}, ${r.callee_id}, '📹 שיחת וידאו שלא נענתה')`;
  }
}

async function logCall(callerId: number, calleeId: number, text: string) {
  await sql`insert into messages (sender_id, receiver_id, body) values (${callerId}, ${calleeId}, ${text})`;
}

export async function GET(req: Request) {
  const user = await getUserForRequest(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  const url = new URL(req.url);
  await expireOld();

  if (url.searchParams.get("mode") === "incoming") {
    const rows = await sql`
      select c.id, u.first_name || ' ' || u.last_name as name from calls c join users u on u.id = c.caller_id
      where c.callee_id = ${user.id} and c.status = 'ringing' order by c.id desc limit 1`;
    return json(rows[0] ? { call: { id: Number(rows[0].id), name: String(rows[0].name) } } : { call: null });
  }

  const id = Number(url.searchParams.get("id"));
  const after = Number(url.searchParams.get("after") ?? 0);
  if (!Number.isSafeInteger(id)) return json({ error: "bad id" }, 400);
  const c = (await sql`select status, caller_id, callee_id from calls where id = ${id}`)[0];
  if (!c || (Number(c.caller_id) !== user.id && Number(c.callee_id) !== user.id)) return json({ error: "not found" }, 404);
  const signals = await sql`
    select id, kind, payload from call_signals where call_id = ${id} and from_id <> ${user.id} and id > ${after} order by id`;
  return json({ status: c.status, signals: signals.map((s) => ({ id: Number(s.id), kind: s.kind, payload: s.payload })) });
}

export async function POST(req: Request) {
  const user = await getUserForRequest(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "");

  if (action === "start") {
    const to = Number(body.to);
    if (!Number.isSafeInteger(to) || to === user.id) return json({ error: "נמען לא תקין" }, 400);
    const other = (await sql`select u.first_name, u.last_name, u.role, u.is_demo, u.gender, p.answers from users u left join profiles p on p.user_id = u.id where u.id = ${to} and not u.suspended`)[0];
    if (!other || other.role === user.role) return json({ error: "אי אפשר להתקשר למשתמש הזה" }, 403);
    if (user.role === "provider" && !(await mayContact(user.id, to))) return json({ error: "אפשר להתקשר רק למי שהגיש מועמדות או פנה אליכם" }, 403);
    await expireOld();
    await sql`update calls set status = 'ended', ended_at = now(), transcript = '' where caller_id = ${user.id} and status in ('ringing', 'active')`;
    const demo = Boolean(other.is_demo) && other.role === "provider";
    const rows = demo
      ? await sql`insert into calls (caller_id, callee_id, status, answered_at) values (${user.id}, ${to}, 'active', now()) returning id`
      : await sql`insert into calls (caller_id, callee_id) values (${user.id}, ${to}) returning id`;
    const gender = other.gender === "male" || other.gender === "female" ? other.gender : null;
    const ans = (other.answers ?? {}) as Record<string, unknown>;
    const biz = ans.kind === "עסק שמחפש עובדים";
    const greeting = biz
      ? `שלום, כאן ${String(ans.bizName ?? other.first_name)}. תודה שהתקשרת! ספרו לנו קצת על עצמכם ועל מה שמעניין אתכם.`
      : g(`שלום, כאן ${other.first_name}. שמח/ה לשמוע ממך! איך אפשר לעזור?`, gender);
    return json({ id: Number(rows[0].id), demo, biz, name: biz ? String(ans.bizName ?? other.first_name) : `${other.first_name} ${other.last_name}`, greeting });
  }

  const id = Number(body.id);
  if (!Number.isSafeInteger(id)) return json({ error: "bad id" }, 400);
  const c = (await sql`select caller_id, callee_id, status, answered_at from calls where id = ${id}`)[0];
  if (!c || (Number(c.caller_id) !== user.id && Number(c.callee_id) !== user.id)) return json({ error: "not found" }, 404);
  const callerId = Number(c.caller_id);
  const calleeId = Number(c.callee_id);

  if (action === "accept") {
    if (calleeId !== user.id) return json({ error: "forbidden" }, 403);
    await sql`update calls set status = 'active', answered_at = now() where id = ${id} and status = 'ringing'`;
    return json({ ok: true });
  }
  if (action === "decline") {
    if (calleeId !== user.id) return json({ error: "forbidden" }, 403);
    const r = await sql`update calls set status = 'declined', ended_at = now() where id = ${id} and status = 'ringing' returning id`;
    if (r.length) await logCall(callerId, calleeId, "📹 שיחת וידאו נדחתה");
    return json({ ok: true });
  }
  if (action === "bot") {
    // A demo provider answers what the customer asks during a simulated call.
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 300) : "";
    if (!text || callerId !== user.id) return json({ error: "bad request" }, 400);
    const p = (await sql`select u.first_name, u.gender, u.is_demo, p.answers from users u left join profiles p on p.user_id = u.id where u.id = ${calleeId}`)[0];
    if (!p || !p.is_demo) return json({ error: "not a demo call" }, 403);
    const gender = p.gender === "male" || p.gender === "female" ? p.gender : null;
    return json({ reply: botReply(text, String(p.first_name), (p.answers ?? {}) as Answers, gender) });
  }
  if (action === "notes") {
    const text = typeof body.text === "string" ? body.text.slice(0, 6000) : "";
    // Only while the call is live, so nothing is kept after it ended.
    if (text && c.status === "active") await sql`update calls set transcript = left(transcript || ' ' || ${text}, 8000) where id = ${id}`;
    return json({ ok: true });
  }
  if (action === "end") {
    const r = await sql`update calls set status = 'ended', ended_at = now() where id = ${id} and status in ('ringing', 'active') returning answered_at, ended_at, status`;
    if (r.length) {
      if (r[0].answered_at) {
        const secs = Math.max(1, Math.round((new Date(r[0].ended_at as string).getTime() - new Date(r[0].answered_at as string).getTime()) / 1000));
        await logCall(callerId, calleeId, `📹 שיחת וידאו (${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")})`);
        const t = String((await sql`select transcript from calls where id = ${id}`)[0]?.transcript ?? "");
        const words = topKeywords(t);
        if (t.length >= 40 && words.length > 0) await logCall(callerId, calleeId, `📝 סיכום אוטומטי של השיחה. נושאים שעלו: ${words.join(", ")}`);
      } else {
        await logCall(callerId, calleeId, "📹 שיחת וידאו שלא נענתה");
      }
      // The words are needed only for the short summary above.
      await sql`update calls set transcript = '' where id = ${id}`;
    }
    return json({ ok: true });
  }
  if (action === "signal") {
    const kind = String(body.kind ?? "");
    const payload = typeof body.payload === "string" ? body.payload : "";
    if (!["offer", "answer", "ice"].includes(kind) || !payload || payload.length > 20000) return json({ error: "bad signal" }, 400);
    if (c.status !== "active") return json({ error: "call not active" }, 409);
    await sql`insert into call_signals (call_id, from_id, kind, payload) values (${id}, ${user.id}, ${kind}, ${payload})`;
    return json({ ok: true });
  }
  return json({ error: "unknown action" }, 400);
}
