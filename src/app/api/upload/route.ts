import { getCurrentUser } from "@/lib/auth";
import { botAttachmentReply } from "@/lib/bot";
import { sql } from "@/lib/db";
import { mayContact } from "@/lib/jobs";
import { saveFile } from "@/lib/files";

const MEDIA_KINDS = ["gallery", "resume", "certificate", "portfolio"];

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "צריך להתחבר" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const purpose = String(form.get("purpose") ?? "");
  if (!(file instanceof File)) return Response.json({ error: "לא נבחר קובץ" }, { status: 400 });

  if (purpose === "chat") {
    const to = Number(form.get("to"));
    if (!Number.isSafeInteger(to) || to === user.id) return Response.json({ error: "נמען לא תקין" }, { status: 400 });
    const other = (await sql`select first_name, role, is_demo, gender from users where id = ${to} and not suspended`)[0];
    if (!other || other.role === user.role) return Response.json({ error: "אי אפשר לשלוח לנמען הזה" }, { status: 403 });
    if (user.role === "provider" && !(await mayContact(user.id, to))) return Response.json({ error: "אפשר לכתוב רק למי שהגיש מועמדות או פנה אליכם" }, { status: 403 });
    const saved = await saveFile(user.id, file);
    if (typeof saved === "string") return Response.json({ error: saved }, { status: 400 });
    const kind = file.type.startsWith("image/") ? "image" : file.type.startsWith("audio/") ? "voice" : "file";
    const label = kind === "file" ? file.name.slice(0, 100) : "";
    await sql`insert into messages (sender_id, receiver_id, body, kind, file_id) values (${user.id}, ${to}, ${label}, ${kind}, ${saved})`;
    if (other.is_demo && other.role === "provider") {
      const reply = botAttachmentReply(kind, String(other.first_name), other.gender === "male" || other.gender === "female" ? other.gender : null);
      await sql`insert into messages (sender_id, receiver_id, body, created_at) values (${to}, ${user.id}, ${reply}, now() + interval '1 second')`;
    }
    return Response.json({ ok: true });
  }

  const saved = await saveFile(user.id, file);
  if (typeof saved === "string") return Response.json({ error: saved }, { status: 400 });

  if (purpose === "avatar") {
    if (!file.type.startsWith("image/")) return Response.json({ error: "תמונת פרופיל חייבת להיות תמונה" }, { status: 400 });
    await sql`update users set avatar_file_id = ${saved} where id = ${user.id}`;
    return Response.json({ ok: true });
  }
  if (user.role === "provider" && MEDIA_KINDS.includes(purpose)) {
    if (purpose === "gallery" && !file.type.startsWith("image/")) return Response.json({ error: "בגלריה אפשר להעלות רק תמונות" }, { status: 400 });
    const title = String(form.get("title") ?? "").trim().slice(0, 80);
    const count = Number((await sql`select count(*)::int as c from provider_media where provider_id = ${user.id}`)[0].c);
    if (count >= 20) return Response.json({ error: "אפשר עד 20 קבצים בפרופיל" }, { status: 400 });
    await sql`insert into provider_media (provider_id, file_id, kind, title) values (${user.id}, ${saved}, ${purpose}, ${title})`;
    return Response.json({ ok: true });
  }
  return Response.json({ error: "בקשה לא תקינה" }, { status: 400 });
}
