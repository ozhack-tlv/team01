import "server-only";
import { sql } from "@/lib/db";

export type Media = { id: number; fileId: number; kind: "gallery" | "resume" | "certificate" | "portfolio"; title: string; isImage: boolean };

export async function listMedia(providerId: number): Promise<Media[]> {
  const rows = await sql`
    select m.id, m.file_id, m.kind, m.title, f.mime, f.name
    from provider_media m join files f on f.id = m.file_id
    where m.provider_id = ${providerId} order by m.created_at desc`;
  return rows.map((r) => ({
    id: Number(r.id),
    fileId: Number(r.file_id),
    kind: r.kind as Media["kind"],
    title: String(r.title) || String(r.name),
    isImage: String(r.mime).startsWith("image/"),
  }));
}

export async function avatarIdOf(userId: number): Promise<number | null> {
  const rows = await sql`select avatar_file_id from users where id = ${userId}`;
  return rows[0]?.avatar_file_id ? Number(rows[0].avatar_file_id) : null;
}

// "Online" = a heartbeat in the last 90 seconds. Demo accounts look online some of the time.
export function isOnline(lastSeen: string | null, isDemo: boolean, id: number): boolean {
  if (isDemo) return id % 3 === 0;
  return !!lastSeen && Date.now() - new Date(lastSeen).getTime() < 90_000;
}
