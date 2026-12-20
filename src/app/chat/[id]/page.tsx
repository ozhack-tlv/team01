import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { isOnline } from "@/lib/media";
import { CallButton } from "./CallButton";
import { Composer } from "./Composer";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listMessages } from "@/lib/chat";
import { getBusiness, mayContact } from "@/lib/jobs";
import { reportUser } from "@/app/jobs/safety";
import { sql } from "@/lib/db";
import { AutoRefresh } from "../AutoRefresh";
import { sendMessage } from "../actions";

export default function ChatWith(props: PageProps<"/chat/[id]">) {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content params={props.params} />
      </Suspense>
    </Shell>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const otherId = Number((await params).id);
  if (!Number.isSafeInteger(otherId) || otherId === user.id) notFound();
  const rows = await sql`select first_name, last_name, role, gender, is_demo, last_seen_at, (typing_to = ${user.id} and typing_at > now() - interval '5 seconds') as typing from users where id = ${otherId}`;
  if (!rows.length || rows[0].role === user.role) notFound();
  const name = `${rows[0].first_name} ${rows[0].last_name}`;
  const online = isOnline(rows[0].last_seen_at ? new Date(rows[0].last_seen_at as string).toISOString() : null, Boolean(rows[0].is_demo), otherId);
  const typing = Boolean(rows[0].typing);
  const messages = await listMessages(user.id, otherId);
  const otherBiz = user.role === "customer" ? await getBusiness(otherId) : null;
  const canSend = user.role === "customer" || (await mayContact(user.id, otherId));
  const send = sendMessage.bind(null, otherId);
  const time = (iso: string) => new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

  return (
    <>
      <AppHeader user={user} />
      <AutoRefresh />
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 pb-10 pt-2">
        <div className="flex items-center gap-3">
          <Link href="/chat" className="text-violet-600 hover:underline">→ כל השיחות</Link>
          <h1 className="text-2xl font-extrabold">{name}</h1>
          {online && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm font-semibold text-emerald-700">🟢 מחובר/ת</span>}
          <Link href={`/provider/${otherId}`} className="text-sm font-semibold text-violet-600 hover:underline">לפרופיל</Link>
          <span className="me-auto">{canSend && <CallButton to={otherId} />}</span>
        </div>
        {otherBiz && (
          <div className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm leading-7 text-amber-900">
            <p className="font-extrabold">🛡️ בטיחות בשיחה עם עסק</p>
            <ul className="mt-1 list-disc ps-5">
              <li>אף עסק לא מבקש תשלום, מסמכים אישיים או פרטי בנק כדי להתקבל לעבודה.</li>
              <li>נפגשים רק במקום ציבורי ובידיעת ההורים, או בשיחת וידאו כאן.</li>
              <li>מרגישים לא נוח? מפסיקים לענות ומדווחים.</li>
            </ul>
            <form action={reportUser} className="mt-2">
              <input type="hidden" name="userId" value={otherId} />
              <input type="hidden" name="reason" value="דיווח מהצ׳אט" />
              <button className="font-semibold text-rose-700 hover:underline">🚩 דיווח על העסק</button>
            </form>
          </div>
        )}
        <div className="mt-4 flex min-h-[320px] flex-1 flex-col gap-2 rounded-3xl bg-white/70 p-5">
          {messages.length === 0 && <p className="m-auto text-slate-500">כתבו את ההודעה הראשונה 👋</p>}
          {messages.map((m) => (
            <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.mine ? "self-start bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white" : "self-end bg-white shadow"}`}>
              {m.kind === "image" && m.fileId && (
                <a href={`/api/files/${m.fileId}`} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/files/${m.fileId}`} alt="תמונה שנשלחה" className="max-h-64 rounded-xl" />
                </a>
              )}
              {m.kind === "voice" && m.fileId && <audio controls preload="none" src={`/api/files/${m.fileId}`} className="max-w-full" />}
              {m.kind === "file" && m.fileId && (
                <a href={`/api/files/${m.fileId}`} target="_blank" rel="noreferrer" className="font-semibold underline">📄 {m.body || "קובץ"}</a>
              )}
              {m.kind === "text" && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
              <p className={`mt-1 text-xs ${m.mine ? "text-white/70" : "text-slate-500"}`}>
                {time(m.createdAt)}
                {m.mine && <span aria-label={m.read ? "נקרא" : "נשלח"} className={m.read ? " font-bold text-sky-200" : ""}>{m.read ? " ✓✓" : " ✓"}</span>}
              </p>
            </div>
          ))}
        </div>
        {typing && <p role="status" className="mt-2 text-sm text-slate-500">{name} מקליד/ה...</p>}
        {canSend ? <Composer otherId={otherId} send={send} /> : <p className="mt-3 rounded-2xl bg-slate-100 p-4 text-center text-sm text-slate-600">אפשר לכתוב רק למי שהגיש מועמדות למשרה שלכם או פנה אליכם קודם.</p>}
      </main>
    </>
  );
}
