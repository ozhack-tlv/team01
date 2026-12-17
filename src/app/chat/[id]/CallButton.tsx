"use client";

export function CallButton({ to }: { to: number }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("nm-start-call", { detail: { to } }))}
      className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 font-bold text-white shadow hover:opacity-90"
    >
      📹 שיחת וידאו
    </button>
  );
}
