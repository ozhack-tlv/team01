"use client";

import { useState, useTransition } from "react";
import { btnPrimary, inputClass } from "@/components/nearme";
import { payBooking } from "./actions";

// Looks like a card form, but nothing typed here is sent anywhere (the inputs have no name).
export function PayForm({ id, amount }: { id: number; amount: number }) {
  const [pending, start] = useTransition();
  const [num, setNum] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          await new Promise((r) => setTimeout(r, 1200));
          await payBooking(id);
        });
      }}
      className="flex flex-col gap-4"
    >
      <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
        🧪 הדגמה בלבד: אין חיוב אמיתי, ושום פרט כרטיס לא נשמר או נשלח. אפשר להקליד מספרים כלשהם.
      </p>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label="מספר כרטיס"
        placeholder="מספר כרטיס (1234 5678 9012 3456)"
        value={num}
        onChange={(e) => setNum(e.target.value.replace(/[^\d ]/g, "").slice(0, 19))}
        required
        dir="ltr"
        className={`${inputClass} text-start`}
      />
      <div className="grid grid-cols-2 gap-3">
        <input aria-label="תוקף" placeholder="MM/YY" maxLength={5} required dir="ltr" autoComplete="off" className={`${inputClass} text-start`} />
        <input aria-label="CVV" placeholder="CVV" inputMode="numeric" maxLength={3} required dir="ltr" autoComplete="off" className={`${inputClass} text-start`} />
      </div>
      <button disabled={pending} className={btnPrimary}>{pending ? "מעבד תשלום..." : `לתשלום ₪${amount}`}</button>
    </form>
  );
}
