import "server-only";
import { sql } from "@/lib/db";

export type Message = { id: number; mine: boolean; body: string; createdAt: string; kind: string; fileId: number | null; read: boolean };
export type Conversation = { userId: number; name: string; last: string; at: string; unread: number };

export async function listConversations(me: number): Promise<Conversation[]> {
  const rows = await sql`
    select distinct on (other) other, name, body, kind, created_at,
      (select count(*)::int from messages m2 where m2.sender_id = t.other and m2.receiver_id = ${me} and m2.read_at is null) as unread
    from (
      select case when m.sender_id = ${me} then m.receiver_id else m.sender_id end as other,
             u.first_name || ' ' || u.last_name as name, m.body, m.kind, m.created_at
      from messages m
      join users u on u.id = case when m.sender_id = ${me} then m.receiver_id else m.sender_id end
      where m.sender_id = ${me} or m.receiver_id = ${me}
    ) t
    order by other, created_at desc`;
  return rows
    .map((r) => ({ userId: Number(r.other), name: String(r.name), last: String(r.body) || (r.kind === "image" ? "📷 תמונה" : r.kind === "voice" ? "🎤 הודעה קולית" : "📎 קובץ"), at: new Date(r.created_at as string).toISOString(), unread: Number(r.unread) }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function listMessages(me: number, other: number): Promise<Message[]> {
  await sql`update messages set read_at = now() where sender_id = ${other} and receiver_id = ${me} and read_at is null`;
  const rows = await sql`
    select id, sender_id, body, created_at, kind, file_id, read_at from messages
    where (sender_id = ${me} and receiver_id = ${other}) or (sender_id = ${other} and receiver_id = ${me})
    order by created_at asc limit 200`;
  return rows.map((r) => ({ id: Number(r.id), mine: Number(r.sender_id) === me, body: String(r.body), createdAt: new Date(r.created_at as string).toISOString(), kind: String(r.kind), fileId: r.file_id ? Number(r.file_id) : null, read: r.read_at !== null }));
}

export async function unreadCount(me: number): Promise<number> {
  const rows = await sql`select count(*)::int as c from messages where receiver_id = ${me} and read_at is null`;
  return Number(rows[0]?.c ?? 0);
}
