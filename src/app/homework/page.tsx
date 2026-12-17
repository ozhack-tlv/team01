import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { todayIsrael } from "@/lib/bookings";
import { listHomework, studentsOf } from "@/lib/homework";
import { deleteHomework } from "./actions";
import { AssignForm, DoneForm } from "./forms";

export default function HomeworkPage(props: PageProps<"/homework">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </Shell>
  );
}

const levels = ["", "קל מאוד", "קל", "בינוני", "קשה", "קשה מאוד"];

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const pre = typeof sp.student === "string" ? Number(sp.student) : 0;
  const user = await requireUser();
  const isProvider = user.role === "provider";
  const items = await listHomework(user.id, user.role);
  const students = isProvider ? await studentsOf(user.id) : [];
  const today = todayIsrael();

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">📚 שיעורי בית</h1>
        <p className="mt-2 text-slate-500">
          {isProvider ? "תנו משימות לתלמידים שלכם, ותראו כמה קשה היה להם." : "המשימות שהמורים שלכם נתנו. סמנו מה עשיתם ודרגו כמה היה קשה."}
        </p>

        {isProvider && (
          <div className="mt-6">
            {students.length === 0 ? (
              <p className="rounded-3xl bg-white/70 p-6 text-slate-500">עדיין אין לכם תלמידים. ברגע שתאשרו שיעור ללקוח, תוכלו לתת לו שיעורי בית.</p>
            ) : (
              <AssignForm students={students} min={today} preselect={pre} />
            )}
          </div>
        )}

        <h2 className="mt-10 text-xl font-bold">{isProvider ? "משימות שנתתי" : "המשימות שלי"}</h2>
        {items.length === 0 ? (
          <p className="mt-3 rounded-3xl bg-white/70 p-8 text-center text-slate-500">{isProvider ? "עוד לא נתתם משימות." : "אין משימות כרגע 🎉"}</p>
        ) : (
          <div className="mt-3 flex flex-col gap-4">
            {items.map((h) => {
              const late = !h.doneAt && h.dueDate && h.dueDate < today;
              return (
                <article key={h.id} className="rounded-3xl border border-white bg-white/80 p-5 shadow-lg shadow-violet-500/5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">{h.title}</h3>
                      <p className="text-sm text-slate-500">{isProvider ? `לתלמיד: ${h.studentName}` : `ממורה: ${h.providerName}`}{h.dueDate ? ` · להגשה עד ${h.dueDate}` : ""}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${h.doneAt ? "bg-emerald-100 text-emerald-700" : late ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>
                      {h.doneAt ? "הושלם ✔" : late ? "באיחור" : "ממתין"}
                    </span>
                  </div>
                  {h.details && <p className="mt-3 whitespace-pre-wrap text-slate-700">{h.details}</p>}
                  {h.doneAt && (
                    <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-slate-700">
                      רמת קושי: <b>{h.difficulty} מתוך 5</b> ({levels[h.difficulty ?? 0]}){h.note ? ` · "${h.note}"` : ""}
                    </p>
                  )}
                  {!isProvider && !h.doneAt && <DoneForm id={h.id} />}
                  {isProvider && (
                    <form action={deleteHomework.bind(null, h.id)} className="mt-3">
                      <button className="text-sm font-semibold text-rose-600 hover:underline">מחיקה</button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
