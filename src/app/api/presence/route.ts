import { getUserForRequest } from "@/lib/auth";
import { sql } from "@/lib/db";

// Heartbeat (online status) and typing indicator.
export async function POST(req: Request) {
  const user = await getUserForRequest(req);
  if (!user) return new Response(null, { status: 401 });
  let to = 0;
  try {
    to = Number((await req.json())?.typingTo ?? 0);
  } catch {
    to = 0;
  }
  if (Number.isSafeInteger(to) && to > 0) {
    await sql`update users set last_seen_at = now(), typing_to = ${to}, typing_at = now() where id = ${user.id}`;
  } else {
    await sql`update users set last_seen_at = now() where id = ${user.id}`;
  }
  return new Response(null, { status: 204 });
}
