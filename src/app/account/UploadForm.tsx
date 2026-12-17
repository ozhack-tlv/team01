"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

// Shrinks big photos in the browser before upload (max 1280px, JPEG).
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
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function UploadForm({ purpose, accept, label, withTitle }: { purpose: string; accept: string; label: string; withTitle?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    const f = input.current?.files?.[0];
    if (!f) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", await shrink(f));
    body.set("purpose", purpose);
    body.set("title", title);
    try {
      const res = await fetch("/api/upload", { method: "POST", body });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setError(j.error ?? "ההעלאה נכשלה");
      else {
        setTitle("");
        if (input.current) input.current.value = "";
        router.refresh();
      }
    } catch {
      setError("ההעלאה נכשלה. בדקו את האינטרנט");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {withTitle && (
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} aria-label="כותרת" placeholder="כותרת (לא חובה)" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2" />
        )}
        <input ref={input} type="file" accept={accept} aria-label={label} className="min-w-0 flex-1 text-sm" />
        <button type="button" onClick={submit} disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-700 disabled:opacity-60">
          {busy ? "מעלים..." : label}
        </button>
      </div>
      {error && <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>}
    </div>
  );
}
