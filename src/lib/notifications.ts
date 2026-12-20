import "server-only";
import { sql } from "@/lib/db";
import { getAnswers } from "@/lib/providers";
import { openSosFor } from "@/lib/sos";
import { categoryById, str } from "@/lib/survey";

export type Notice = { icon: string; text: string; href: string; at: string };

// Notifications are derived from the data (no extra table): what needs the user's attention now.
export async function getNotifications(userId: number, role: "customer" | "provider"): Promise<Notice[]> {
  const out: Notice[] = [];
  const iso = (v: unknown) => new Date(v as string).toISOString();

  const msgs = await sql`
    select m.sender_id, u.first_name || ' ' || u.last_name as name, count(*)::int as n, max(m.created_at) as at
    from messages m join users u on u.id = m.sender_id
    where m.receiver_id = ${userId} and m.read_at is null group by m.sender_id, name`;
  for (const r of msgs) out.push({ icon: "💬", text: `${r.name}: ${r.n === 1 ? "הודעה חדשה" : `${r.n} הודעות חדשות`}`, href: `/chat/${r.sender_id}`, at: iso(r.at) });

  if (role === "provider") {
    const mineAns = await getAnswers(userId);
    for (const s of await openSosFor(userId, str(mineAns, "profession"), str(mineAns, "city"))) {
      out.push({ icon: "🚨", text: `${s.customerName} צריך/ה עזרה עכשיו ב${categoryById(s.category)?.label ?? "תחום שלכם"}`, href: `/sos/${s.id}`, at: s.createdAt });
    }
    const apps = await sql`
      select a.id, a.job_id, j.title, u.first_name || ' ' || u.last_name as name, a.created_at as at
      from job_applications a join jobs j on j.id = a.job_id join users u on u.id = a.applicant_id
      where j.business_id = ${userId} and a.status = 'new' order by a.created_at desc limit 10`;
    for (const r of apps) out.push({ icon: "💼", text: `${r.name} הגיש/ה מועמדות למשרה: ${r.title}`, href: `/jobs/${r.job_id}/applicants`, at: iso(r.at) });
    const pend = await sql`
      select b.id, u.first_name || ' ' || u.last_name as name, b.booking_date::text as d, b.slot, b.created_at as at
      from bookings b join users u on u.id = b.customer_id
      where b.provider_id = ${userId} and b.status = 'pending' order by b.created_at desc limit 10`;
    for (const r of pend) out.push({ icon: "📅", text: `${r.name} מבקש/ת שיעור ב-${r.d} בשעה ${r.slot}`, href: "/bookings", at: iso(r.at) });
    const paid = await sql`
      select u.first_name || ' ' || u.last_name as name, b.paid_at as at
      from bookings b join users u on u.id = b.customer_id
      where b.provider_id = ${userId} and b.paid_at > now() - interval '7 days' order by b.paid_at desc limit 5`;
    for (const r of paid) out.push({ icon: "💰", text: `${r.name} שילם/ה על שיעור`, href: "/dashboard", at: iso(r.at) });
    const hw = await sql`
      select h.title, h.difficulty, h.done_at as at, u.first_name || ' ' || u.last_name as name
      from homework h join users u on u.id = h.student_id
      where h.provider_id = ${userId} and h.done_at > now() - interval '7 days' order by h.done_at desc limit 5`;
    for (const r of hw) out.push({ icon: "✅", text: `${r.name} השלים/ה "${r.title}" (קושי ${r.difficulty}/5)`, href: "/homework", at: iso(r.at) });
  } else {
    const sosAns = await sql`
      select s.id, s.category, count(r.id)::int as n, max(r.created_at) as at
      from sos_requests s join sos_responses r on r.request_id = s.id
      where s.customer_id = ${userId} and s.status = 'open' and s.created_at > now() - interval '3 hours' group by s.id, s.category`;
    for (const r of sosAns) out.push({ icon: "✋", text: `${r.n} נותני שירות פנויים ענו לבקשה הדחופה שלכם`, href: `/sos/${r.id}`, at: iso(r.at) });
    const jobUpd = await sql`
      select a.status, j.id as job_id, j.title, a.updated_at as at
      from job_applications a join jobs j on j.id = a.job_id
      where a.applicant_id = ${userId} and a.status <> 'new' and a.updated_at > now() - interval '7 days'
      order by a.updated_at desc limit 5`;
    for (const r of jobUpd) {
      const t = r.status === "hired" ? "התקבלת למשרה" : r.status === "invited" ? "הוזמנת לראיון למשרה" : "המועמדות שלך לא התקבלה למשרה";
      out.push({ icon: r.status === "hired" ? "🎉" : r.status === "invited" ? "📞" : "😕", text: `${t}: ${r.title}`, href: `/jobs/${r.job_id}`, at: iso(r.at) });
    }
    const upd = await sql`
      select b.status, u.first_name || ' ' || u.last_name as name, b.updated_at as at
      from bookings b join users u on u.id = b.provider_id
      where b.customer_id = ${userId} and b.status in ('accepted', 'declined') and b.updated_at > now() - interval '3 days'
      order by b.updated_at desc limit 5`;
    for (const r of upd) out.push({ icon: r.status === "accepted" ? "🎉" : "😕", text: `${r.name} ${r.status === "accepted" ? "אישר/ה את השיעור" : "דחה/תה את הבקשה"}`, href: "/bookings", at: iso(r.at) });
    const hw = await sql`
      select h.title, h.due_date::text as d, h.created_at as at, u.first_name || ' ' || u.last_name as name
      from homework h join users u on u.id = h.provider_id
      where h.student_id = ${userId} and h.done_at is null order by h.created_at desc limit 5`;
    for (const r of hw) out.push({ icon: "📚", text: `שיעורי בית חדשים מ-${r.name}: ${r.title}${r.d ? ` (עד ${r.d})` : ""}`, href: "/homework", at: iso(r.at) });
    const unpaid = await sql`
      select u.first_name || ' ' || u.last_name as name, b.updated_at as at
      from bookings b join users u on u.id = b.provider_id
      where b.customer_id = ${userId} and b.status = 'completed' and b.paid_at is null order by b.updated_at desc limit 3`;
    for (const r of unpaid) out.push({ icon: "💳", text: `ממתין תשלום ל-${r.name}`, href: "/bookings", at: iso(r.at) });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
