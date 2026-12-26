"use client";
import { useRef, useState } from "react";

const story =
  "נועה רוצה לנגן בהופעה של סוף השנה. היא עונה על כמה שאלות קצרות, מוצאת את יובל, מורה לגיטרה, קוראת ביקורות, שולחת הודעה בצ'אט וקובעת שיעור. אח שלה מוצא עבודה ראשונה במאפייה, אמא מוצאת בייביסיטר, ואחרי שישה שבועות נועה על הבמה.";

/** The NearMe+ film (made by the scripts in /video). The captions are part of the picture. */
export function SiteFilm() {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#1b0e4a] shadow-2xl shadow-violet-500/30">
        <video
          ref={video}
          poster="/video/story.jpg"
          preload="none"
          playsInline
          controls={started}
          onPlay={() => setStarted(true)}
          aria-label={`סרטון: ${story}`}
          className="block h-full w-full"
        >
          {/* A lighter file for phones, the sharp 60 fps one for wider screens. */}
          <source src="/video/story-small.mp4" type="video/mp4" media="(max-width: 640px)" />
          <source src="/video/story.mp4" type="video/mp4" />
        </video>
        {!started && (
          <button
            type="button"
            onClick={() => video.current?.play().catch(() => setStarted(true))}
            aria-label="הפעלת הסרטון"
            className="absolute inset-0 grid place-items-center bg-black/15 transition hover:bg-black/5"
          >
            <span aria-hidden className="grid h-20 w-20 place-items-center rounded-full bg-white/95 ps-1 text-3xl text-violet-700 shadow-xl">▶</span>
          </button>
        )}
      </div>
      <p className="mt-3 text-center text-sm text-slate-500">49 שניות, עם קריינות וכתוביות</p>
    </div>
  );
}
