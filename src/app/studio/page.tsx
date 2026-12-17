import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shell } from "@/components/nearme";
import { AppHeader } from "@/components/providers";
import { requireUser } from "@/lib/auth";
import { getProvider } from "@/lib/providers";
import { str } from "@/lib/survey";
import { getVideo, videoBase } from "@/lib/videos";
import { deleteVideo } from "./actions";
import { StudioClient } from "./StudioClient";

export default function StudioPage() {
  return (
    <Shell>
      <Suspense fallback={<p className="p-10 text-center text-slate-500">טוען...</p>}>
        <StudioContent />
      </Suspense>
    </Shell>
  );
}

async function StudioContent() {
  const user = await requireUser();
  if (user.role !== "provider") redirect("/home");
  const me = await getProvider(user.id);
  if (!me) redirect("/home");
  const saved = await getVideo(user.id);
  const { professionTitle: _title, ...base } = videoBase(me, me.gender ?? "female");
  void _title;

  return (
    <>
      <AppHeader user={user} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">🎬 סטודיו סרטונים</h1>
        <p className="mt-2 max-w-2xl text-slate-500">
          צרו סרטון פרסומת קצר על עצמכם: עם אנימציה, כתוביות בעברית וקריינות. הקריינות אומרת בדיוק את מה שכתבתם. הסרטון יוצג בפרופיל.
        </p>
        <div className="mt-8">
          <StudioClient
            base={base}
            category={str(me.a, "profession")}
            gender={me.gender}
            initialPrompt={saved?.prompt ?? ""}
            initialTheme={saved?.theme ?? "violet"}
            initialVoice={saved?.script.voice ?? me.gender ?? "female"}
            hasSaved={Boolean(saved)}
          />
        </div>
        {saved && (
          <form action={deleteVideo} className="mt-10">
            <button className="text-sm font-semibold text-rose-600 hover:underline">מחיקת הסרטון מהפרופיל</button>
          </form>
        )}
      </main>
    </>
  );
}
