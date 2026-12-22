import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { listBookings } from "@/lib/bookings";
import { categoryById, str } from "@/lib/survey";
import { PayForm } from "../PayForm";

export default function PayPage(props: PageProps<"/pay/[id]">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </Shell>
  );
}

async function Content({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  const b = (await listBookings(user.id, "customer")).find((x) => x.id === id);
  if (user.role !== "customer" || !b || (b.status !== "accepted" && b.status !== "completed")) notFound();
  const amount = Number(str(b.providerAnswers, "price")) || 0;
  const cat = categoryById(str(b.providerAnswers, "profession"));
  const paidRow = b.paid ? (await sql`select paid_at from bookings where id = ${b.id} and customer_id = ${user.id}`)[0] : undefined;
  const paidAt = paidRow?.paid_at ? new Date(paidRow.paid_at).toLocaleString("he-IL", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jerusalem" }) : "";

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-lg flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold">💳 תשלום</h1>
        <div className="mt-5 rounded-3xl border border-white bg-white/85 p-6 shadow-lg shadow-violet-500/5">
          <p className="font-bold">{b.providerName}</p>
          <p className="text-slate-500">{cat?.label ?? "שיעור"} · {b.date} · {b.slot}</p>
          <p className="mt-3 text-3xl font-extrabold">₪{amount}</p>
          <div className="mt-6">
            {b.paid ? (
              <div role="status" className="rounded-2xl bg-emerald-50 p-6 text-center">
                <div className="text-5xl">✅</div>
                <p className="mt-3 text-xl font-bold text-emerald-700">{sp.done ? "התשלום התקבל, תודה!" : "כבר שולם"}</p>
                <dl className="mt-5 space-y-2 rounded-2xl bg-white p-4 text-start text-sm" aria-label="קבלה">
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">מספר קבלה</dt><dd className="font-bold">NM-{String(b.id).padStart(5, "0")}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">תאריך תשלום</dt><dd className="font-bold">{paidAt}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">שירות</dt><dd className="font-bold">{cat?.label ?? "שיעור"} עם {b.providerName}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">מועד</dt><dd className="font-bold">{b.date} · {b.slot}</dd></div>
                  <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-base"><dt className="font-bold">סה״כ שולם</dt><dd className="font-extrabold text-emerald-700">₪{amount}</dd></div>
                  <p className="pt-1 text-xs text-slate-400">תשלום לדוגמה (דמו). לא נשמרו פרטי כרטיס.</p>
                </dl>
                <Link href="/bookings" className="mt-3 inline-block font-semibold text-violet-600 hover:underline">חזרה להזמנות ←</Link>
              </div>
            ) : (
              <PayForm id={b.id} amount={amount} />
            )}
          </div>
        </div>
      </main>
    </>
  );
}
