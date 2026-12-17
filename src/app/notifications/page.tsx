import Link from "next/link";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/notifications";

export default function NotificationsPage() {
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
  const items = await getNotifications(user.id, user.role);
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🔔 התראות</h1>
        {items.length === 0 ? (
          <div className="mt-6 rounded-3xl bg-white/70 p-10 text-center">
            <div className="text-5xl">🎉</div>
            <p className="mt-4 text-lg font-semibold">אין התראות חדשות</p>
          </div>
        ) : (
          <ul className="mt-6 flex flex-col gap-3">
            {items.map((n, i) => (
              <li key={i}>
                <Link href={n.href} className="flex items-center gap-4 rounded-3xl border border-white bg-white/85 p-4 shadow-lg shadow-violet-500/5 hover:shadow-xl">
                  <span className="text-3xl" aria-hidden>{n.icon}</span>
                  <span className="font-semibold">{n.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
