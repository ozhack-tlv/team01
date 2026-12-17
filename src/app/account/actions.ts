"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function deleteMedia(id: number) {
  const user = await getCurrentUser();
  if (!user) return;
  await sql`delete from files where id = (select file_id from provider_media where id = ${id} and provider_id = ${user.id})`;
  revalidatePath("/account");
  revalidatePath(`/provider/${user.id}`);
}

export async function removeAvatar() {
  const user = await getCurrentUser();
  if (!user) return;
  await sql`delete from files where id = (select avatar_file_id from users where id = ${user.id})`;
  revalidatePath("/account");
}
