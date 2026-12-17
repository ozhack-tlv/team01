import "server-only";
import { sql } from "@/lib/db";

export async function favoriteIds(userId: number): Promise<number[]> {
  const rows = await sql`select provider_id from favorites where user_id = ${userId} order by created_at desc`;
  return rows.map((r) => Number(r.provider_id));
}

export async function isFavorite(userId: number, providerId: number): Promise<boolean> {
  const rows = await sql`select 1 from favorites where user_id = ${userId} and provider_id = ${providerId}`;
  return rows.length > 0;
}
