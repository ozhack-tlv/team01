"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";

async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function Composer({ otherId, send }: { otherId: number; send: (fd: FormData) => Promise<void> }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const textInput = useRef<HTMLInputElement>(null);
  const lastTyping = useRef(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("purpose", "chat");
    body.set("to", String(otherId));
    try {
      const res = await fetch("/api/upload", { method: "POST", body });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setError(j.error ?? "השליחה נכשלה");
      else router.refresh();
    } catch {
      setError("השליחה נכשלה. בדקו את האינטרנט");
    }
    setBusy(false);
  }

  function typing() {
    const now = Date.now();
    if (now - lastTyping.current < 2500) return;
    lastTyping.current = now;
    fetch("/api/presence", { method: "POST", headers: { "x-nm-uid": sessionStorage.getItem("nm_uid") ?? "" }, body: JSON.stringify({ typingTo: otherId }) }).catch(() => {});
  }

  async function toggleRecord() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const type = rec.mimeType || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        const blob = new Blob(chunks, { type });
        if (blob.size > 0) void upload(new File([blob], `voice.${ext}`, { type }));
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      setTimeout(() => rec.state === "recording" && rec.stop(), 60000);
    } catch {
      setError("אין גישה למיקרופון. אשרו הרשאה בדפדפן");
    }
  }

  return (
    <div className="mt-3">
      <form
        action={async (fd) => {
          await send(fd);
          if (textInput.current) textInput.current.value = "";
        }}
        className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
      >
        <input ref={textInput} name="body" aria-label="הודעה" required maxLength={1000} autoComplete="off" onChange={typing} placeholder="כתבו הודעה..." className={`${inputClass} min-w-0 flex-1`} />
        <input
          ref={fileInput}
          type="file"
          hidden
          accept="image/*,application/pdf"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) await upload(await shrink(f));
          }}
        />
        <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} aria-label="צירוף תמונה או קובץ" className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl shadow hover:bg-violet-50">📎</button>
        <button type="button" onClick={toggleRecord} disabled={busy} aria-label={recording ? "עצירה ושליחה" : "הקלטת הודעה קולית"} className={`grid h-12 w-12 place-items-center rounded-2xl text-xl shadow ${recording ? "animate-pulse bg-rose-600 text-white" : "bg-white hover:bg-violet-50"}`}>
          {recording ? "⏹" : "🎤"}
        </button>
        <button className={btnPrimary}>שליחה</button>
      </form>
      {recording && <p role="status" className="mt-2 text-sm font-medium text-rose-600">מקליטים... לחצו ⏹ כדי לשלוח</p>}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-rose-700">{error}</p>}
    </div>
  );
}
