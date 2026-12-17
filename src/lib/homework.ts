import "server-only";
import { sql } from "@/lib/db";

export type Homework = {
  id: number;
  providerId: number;
  studentId: number;
  providerName: string;
  studentName: string;
  title: string;
  details: string;
  dueDate: string | null;
  createdAt: string;
  doneAt: string | null;
  difficulty: number | null;
  note: string | null;
};

export async function listHomework(userId: number, role: "customer" | "provider"): Promise<Homework[]> {
  const rows = await sql`
    select h.*, h.due_date::text as due_text,
           p.first_name || ' ' || p.last_name as provider_name,
           s.first_name || ' ' || s.last_name as student_name
    from homework h
    join users p on p.id = h.provider_id
    join users s on s.id = h.student_id
    where (${role}::text = 'provider' and h.provider_id = ${userId})
       or (${role}::text = 'customer' and h.student_id = ${userId})
    order by (h.done_at is not null), h.created_at desc
    limit 100`;
  return rows.map((r) => ({
    id: Number(r.id),
    providerId: Number(r.provider_id),
    studentId: Number(r.student_id),
    providerName: String(r.provider_name),
    studentName: String(r.student_name),
    title: String(r.title),
    details: String(r.details ?? ""),
    dueDate: (r.due_text as string | null) ?? null,
    createdAt: new Date(r.created_at as string).toISOString(),
    doneAt: r.done_at ? new Date(r.done_at as string).toISOString() : null,
    difficulty: r.difficulty === null ? null : Number(r.difficulty),
    note: (r.student_note as string | null) ?? null,
  }));
}

// Students a provider can give homework to: customers with an accepted or completed booking.
export async function studentsOf(providerId: number): Promise<{ id: number; name: string }[]> {
  const rows = await sql`
    select distinct u.id, u.first_name || ' ' || u.last_name as name
    from bookings b join users u on u.id = b.customer_id
    where b.provider_id = ${providerId} and b.status in ('accepted', 'completed')
    order by name`;
  return rows.map((r) => ({ id: Number(r.id), name: String(r.name) }));
}
