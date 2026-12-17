import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { avatarIdOf, listMedia } from "@/lib/media";
import { Avatar } from "@/components/providers";
import { deleteMedia, removeAvatar } from "./actions";
import { PasswordForm } from "./PasswordForm";
import { UploadForm } from "./UploadForm";

const kinds = [
  { id: "gallery", title: "גלריית תמונות", accept: "image/*", btn: "העלאת תמונה" },
  { id: "resume", title: "קורות חיים", accept: "application/pdf,image/*", btn: "העלאת קובץ" },
  { id: "certificate", title: "תעודות והסמכות", accept: "application/pdf,image/*", btn: "העלאת תעודה" },
  { id: "portfolio", title: "תיק עבודות", accept: "application/pdf,image/*", btn: "העלאת עבודה" },
] as const;

export default function AccountPage() {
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
  const avatarId = await avatarIdOf(user.id);
  const media = user.role === "provider" ? await listMedia(user.id) : [];
  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold">⚙️ החשבון שלי</h1>
        <p className="mt-2 text-slate-500">מחוברים בתור {user.firstName} {user.lastName} ({user.username})</p>
        <div className="mt-6 rounded-3xl border border-white bg-white/85 p-6 shadow-lg shadow-violet-500/5">
          <h2 className="mb-4 text-xl font-bold">תמונת פרופיל</h2>
          <div className="mb-4 flex items-center gap-4">
            <Avatar p={{ id: user.id, firstName: user.firstName, lastName: user.lastName, avatarId }} size="xl" />
            {avatarId && (
              <form action={removeAvatar}>
                <button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50">הסרת התמונה</button>
              </form>
            )}
          </div>
          <UploadForm purpose="avatar" accept="image/*" label="העלאת תמונה" />
        </div>
        {kinds.filter(() => user.role === "provider").map((k) => (
          <div key={k.id} className="mt-6 rounded-3xl border border-white bg-white/85 p-6 shadow-lg shadow-violet-500/5">
            <h2 className="mb-4 text-xl font-bold">{k.title}</h2>
            <ul className="mb-4 flex flex-wrap gap-3">
              {media.filter((m) => m.kind === k.id).map((m) => (
                <li key={m.id} className="flex items-center gap-2 rounded-2xl bg-slate-50 p-2">
                  {m.isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/files/${m.fileId}`} alt={m.title} className="h-16 w-16 rounded-xl object-cover" />
                  ) : (
                    <a href={`/api/files/${m.fileId}`} target="_blank" rel="noreferrer" className="px-2 font-semibold text-violet-700 hover:underline">📄 {m.title}</a>
                  )}
                  <form action={deleteMedia.bind(null, m.id)}>
                    <button aria-label={`מחיקת ${m.title}`} className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50">🗑️</button>
                  </form>
                </li>
              ))}
              {media.filter((m) => m.kind === k.id).length === 0 && <li className="text-slate-500">עדיין לא הועלו קבצים.</li>}
            </ul>
            <UploadForm purpose={k.id} accept={k.accept} label={k.btn} withTitle={k.id !== "gallery"} />
          </div>
        ))}
        <div className="mt-6 rounded-3xl border border-white bg-white/85 p-6 shadow-lg shadow-violet-500/5">
          <h2 className="mb-4 text-xl font-bold">החלפת סיסמה</h2>
          <PasswordForm />
        </div>
      </main>
    </>
  );
}
