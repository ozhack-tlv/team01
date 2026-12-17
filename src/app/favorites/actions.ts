"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function toggleFavorite(providerId: number) {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (user.role !== "customer" || !Number.isSafeInteger(providerId)) return;
  const removed = await sql`delete from favorites where user_id = ${user.id} and provider_id = ${providerId} returning 1`;
  if (removed.length === 0) {
    await sql`
      insert into favorites (user_id, provider_id)
      select ${user.id}, id from users where id = ${providerId} and role = 'provider'
      on conflict do nothing`;
  }
  revalidatePath(`/provider/${providerId}`);
  revalidatePath("/favorites");
}
