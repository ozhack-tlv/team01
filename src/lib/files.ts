import "server-only";
import { sql } from "@/lib/db";

export const MAX_BYTES = 3_500_000;
export const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg"];

export async function saveFile(ownerId: number, file: File): Promise<number | string> {
  const mime = file.type.split(";")[0];
  if (!ALLOWED.includes(mime)) return "סוג הקובץ לא נתמך (תמונה, PDF או הקלטה)";
  if (file.size === 0 || file.size > MAX_BYTES) return "הקובץ גדול מדי (עד 3.5MB)";
  const hex = Buffer.from(await file.arrayBuffer()).toString("hex");
  const name = (file.name || "file").slice(0, 120);
  const rows = await sql`
    insert into files (owner_id, mime, name, size, data)
    values (${ownerId}, ${mime}, ${name}, ${file.size}, decode(${hex}, 'hex')) returning id`;
  return Number(rows[0].id);
}
