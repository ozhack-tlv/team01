import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { btnPrimary, inputClass, Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listMessages } from "@/lib/chat";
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
  const rows = await sql`select first_name, last_name, role from users where id = ${otherId}`;
  if (!rows.length || rows[0].role === user.role) notFound();
  const name = `${rows[0].first_name} ${rows[0].last_name}`;
  const messages = await listMessages(user.id, otherId);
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
          <Link href={`/provider/${otherId}`} className="me-auto text-sm font-semibold text-violet-600 hover:underline">לפרופיל</Link>
        </div>
        <div className="mt-4 flex min-h-[320px] flex-1 flex-col gap-2 rounded-3xl bg-white/70 p-5">
          {messages.length === 0 && <p className="m-auto text-slate-500">כתבו את ההודעה הראשונה 👋</p>}
          {messages.map((m) => (
            <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.mine ? "self-start bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white" : "self-end bg-white shadow"}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`mt-1 text-xs ${m.mine ? "text-white/70" : "text-slate-500"}`}>{time(m.createdAt)}</p>
            </div>
          ))}
        </div>
        <form action={send} className="mt-3 flex gap-3">
          <input name="body" aria-label="הודעה" required maxLength={1000} autoComplete="off" placeholder="כתבו הודעה..." className={`${inputClass} flex-1`} />
          <button className={btnPrimary}>שליחה</button>
        </form>
      </main>
    </>
  );
}
