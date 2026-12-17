import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

// Serves a stored file to a signed-in user who is allowed to see it.
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const id = Number((await ctx.params).id);
  if (!Number.isSafeInteger(id)) return new Response("Not found", { status: 404 });
  const rows = await sql`
    select f.mime, f.name, f.owner_id, encode(f.data, 'base64') as b64,
      exists (select 1 from users u where u.avatar_file_id = f.id) as is_avatar,
      exists (select 1 from provider_media m where m.file_id = f.id) as is_media,
      exists (select 1 from messages m where m.file_id = f.id and (m.sender_id = ${user.id} or m.receiver_id = ${user.id})) as in_my_chat
    from files f where f.id = ${id}`;
  const f = rows[0];
  if (!f) return new Response("Not found", { status: 404 });
  if (!(f.is_avatar || f.is_media || f.in_my_chat || Number(f.owner_id) === user.id)) return new Response("Forbidden", { status: 403 });
  const mime = String(f.mime);
  return new Response(Buffer.from(String(f.b64), "base64"), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(String(f.name))}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
