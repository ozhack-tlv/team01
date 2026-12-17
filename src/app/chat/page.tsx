import Link from "next/link";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { listConversations } from "@/lib/chat";
import { AutoRefresh } from "./AutoRefresh";

export default function ChatPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <Content />
      </Suspense>
    </Shell>
  );
}

async function Content() {
  const user = await requireUser();
  const convs = await listConversations(user.id);
  return (
    <>
      <AppHeader user={user} />
      <AutoRefresh />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">💬 הודעות</h1>
        {convs.length === 0 ? (
          <div className="mt-6 rounded-3xl bg-white/70 p-10 text-center">
            <div className="text-5xl">💬</div>
            <p className="mt-4 text-lg font-semibold">עדיין אין שיחות</p>
            <p className="mt-1 text-slate-500">היכנסו לפרופיל של נותן שירות ולחצו על &quot;שלחו הודעה&quot;.</p>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-3">
            {convs.map((c) => (
              <Link key={c.userId} href={`/chat/${c.userId}`} className="flex items-center gap-4 rounded-3xl border border-white bg-white/80 p-4 shadow-lg shadow-violet-500/5 hover:shadow-xl">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-lg font-bold text-white">{c.name.slice(0, 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{c.name}</span>
                  <span className="block truncate text-slate-500">{c.last}</span>
                </span>
                {c.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-fuchsia-600 px-2 text-xs font-bold text-white">{c.unread}</span>}
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
