"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";

// Demo payment: no card data is received or stored, only the booking is marked as paid.
export async function payBooking(id: number) {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  await sql`
    update bookings set paid_at = now(), updated_at = now()
    where id = ${id} and customer_id = ${user.id} and status in ('accepted', 'completed') and paid_at is null`;
  revalidatePath("/bookings");
  revalidatePath("/dashboard");
  redirect(`/pay/${id}?done=1`);
}
