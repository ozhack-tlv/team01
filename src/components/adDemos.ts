// Animated "live demo" mock screens for the site's explainer video, drawn with canvas.
// Each demo draws inside a phone-like card centered at (cx, 400) and animates with the scene's local time.

type C = CanvasRenderingContext2D;
export type DemoKind = "filters" | "reviews" | "notifications" | "search" | "map" | "trust" | "chat" | "book" | "homework" | "dashboard" | "studio" | "jobs" | "sos" | "learn";
export const demoKinds: DemoKind[] = ["filters", "reviews", "notifications", "search", "map", "trust", "chat", "book", "homework", "dashboard", "studio", "jobs", "sos", "learn"];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const bounce = (t: number) => {
  const x = clamp(t);
  if (x < 0.55) return (x / 0.55) ** 2;
  if (x < 0.8) return 1 - 0.18 * Math.sin(((x - 0.55) / 0.25) * Math.PI);
  return 1 - 0.05 * Math.sin(((x - 0.8) / 0.2) * Math.PI);
};
const seg = (lt: number, start: number, dur: number) => clamp((lt - start) / dur);

function box(c: C, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 2;
    c.stroke();
  }
}

function text(c: C, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "right", weight = 700, dir: CanvasDirection = "rtl") {
  c.font = `${weight} ${size}px Heebo, sans-serif`;
  c.fillStyle = color;
  c.textAlign = align;
  c.direction = dir;
  c.fillText(s, x, y);
}

function cursor(c: C, x: number, y: number, press: number) {
  c.save();
  c.translate(x, y);
  const s = 1 - 0.18 * press;
  c.scale(s, s);
  c.shadowColor = "rgba(0,0,0,0.35)";
  c.shadowBlur = 10;
  c.fillStyle = "#111";
  c.strokeStyle = "#fff";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 34);
  c.lineTo(9, 26);
  c.lineTo(15, 40);
  c.lineTo(22, 37);
  c.lineTo(16, 24);
  c.lineTo(28, 24);
  c.closePath();
  c.stroke();
  c.fill();
  if (press > 0.05) {
    c.shadowBlur = 0;
    c.strokeStyle = `rgba(124,58,237,${0.6 * (1 - press)})`;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 14 + press * 28, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

// Moves a point along waypoints [time, x, y]; returns the position at lt.
function path(lt: number, pts: [number, number, number][]): [number, number] {
  if (lt <= pts[0][0]) return [pts[0][1], pts[0][2]];
  for (let i = 1; i < pts.length; i++) {
    if (lt <= pts[i][0]) {
      const t = ease((lt - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
      return [pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t, pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t];
    }
  }
  const p = pts[pts.length - 1];
  return [p[1], p[2]];
}
const pulse = (lt: number, at: number) => (lt >= at && lt < at + 0.4 ? (lt - at) / 0.4 : 0);

export function drawDemo(c: C, kind: DemoKind, lt: number, time: number, accent: string, via: string, cx: number, pop: number) {
  c.save();
  c.translate(cx, 372 + Math.sin(time * 1.3) * 4);
  c.scale(0.84 * (0.92 + 0.08 * pop), 0.84 * (0.92 + 0.08 * pop));
  c.shadowColor = "rgba(0,0,0,0.45)";
  c.shadowBlur = 50;
  box(c, -285, -265, 570, 530, 40, "#ffffff");
  c.shadowBlur = 0;
  c.save();
  c.beginPath();
  c.roundRect(-285, -265, 570, 530, 40);
  c.clip();
  box(c, -285, -265, 570, 14, 0, via);
  DEMOS[kind](c, lt, accent, via);
  // one soft shine sweeps across the screen as it appears
  const sh = clamp((lt - 0.35) / 0.9);
  if (sh > 0 && sh < 1) {
    const gx = -420 + sh * 840;
    const g = c.createLinearGradient(gx - 110, 0, gx + 110, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.38)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(-285, -265, 570, 530);
  }
  c.restore();
  c.restore();
}

const DEMOS: Record<DemoKind, (c: C, lt: number, accent: string, via: string) => void> = {
  filters(c, lt, accent, via) {
    text(c, "סינון", 255, -205, 36, "#0f172a", "right", 800);
    const chip = (label: string, x: number, y: number, w: number, on: boolean) => {
      box(c, x, y, w, 52, 26, on ? via : "#f1f5f9");
      text(c, label, x + w / 2, y + 36, 24, on ? "#fff" : "#334155", "center", 700);
    };
    text(c, "מגדר", 255, -140, 24, "#64748b", "right", 600);
    chip("אישה", 125, -125, 130, lt > 1.1);
    chip("גבר", -15, -125, 130, false);
    text(c, "מרחק", 255, -35, 24, "#64748b", "right", 600);
    box(c, -255, -10, 510, 12, 6, "#e2e8f0");
    const k = ease((lt - 1.5) / 1.1);
    const sx = 250 - k * 330;
    box(c, sx, -10, 255 - sx, 12, 6, via);
    c.beginPath();
    c.arc(sx, -4, 20, 0, Math.PI * 2);
    c.fillStyle = "#fff";
    c.shadowColor = "rgba(0,0,0,0.3)";
    c.shadowBlur = 8;
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = via;
    c.lineWidth = 5;
    c.stroke();
    text(c, `עד ${Math.round(50 - 45 * k)} ק״מ`, -255, -35, 24, via, "left", 800);
    text(c, "התאמה", 255, 65, 24, "#64748b", "right", 600);
    chip("מעל 60%", 130, 80, 125, false);
    chip("מעל 70%", -10, 80, 125, lt > 3);
    chip("מעל 90%", -150, 80, 125, false);
    text(c, "מאומתים בלבד", 255, 175, 26, "#0f172a");
    const on = lt > 3.6;
    box(c, -255, 145, 84, 46, 23, on ? "#10b981" : "#cbd5e1");
    c.beginPath();
    c.arc(on ? -190 : -233, 168, 17, 0, Math.PI * 2);
    c.fillStyle = "#fff";
    c.fill();
    const n = Math.round(9 - 5 * ease((lt - 1.2) / 3));
    box(c, -255, 205, 510, 44, 22, "#ede9fe");
    text(c, `נמצאו ${n} נותני שירות שמתאימים`, 0, 236, 24, via, "center", 800);
    const [x, y] = path(lt, [[0, 100, 180], [0.9, 190, -100], [1.4, 150, -4], [2.6, -80, -4], [2.9, -80, 110], [3.5, -200, 168], [3.9, -200, 168]]);
    cursor(c, x, y, Math.max(pulse(lt, 1.1), pulse(lt, 3), pulse(lt, 3.6)));
    void accent;
  },

  jobs(c, lt, accent, via) {
    text(c, "עבודות לנוער", 255, -205, 36, "#0f172a", "right", 800);
    // age chip pops in first
    const chipT = ease((lt - 0.3) / 0.4);
    c.save();
    c.globalAlpha = chipT;
    box(c, -255, -232, 190, 44, 22, "#ede9fe");
    text(c, "מותאם לגיל 16", -160, -202, 21, via, "center", 800);
    c.restore();
    const jobs = [
      { t: "מלצר/ית", s: "קפה השכונה", pay: "₪36", at: 0.6 },
      { t: "קופאי/ת", s: "הפיצוציה של שמעון", pay: "₪34", at: 1.2 },
    ];
    jobs.forEach((j, i) => {
      const k = ease((lt - j.at) / 0.55);
      const y = -150 + i * 150 + (1 - k) * 60;
      c.save();
      c.globalAlpha = k;
      box(c, -255, y, 510, 128, 28, "#ffffff", "#e2e8f0");
      text(c, j.t, 235, y + 44, 32, "#0f172a", "right", 800);
      text(c, `${j.s} · מאומת ✓`, 235, y + 80, 21, "#64748b", "right", 600);
      box(c, -235, y + 18, 150, 50, 25, "#d1fae5");
      text(c, `${j.pay} לשעה`, -160, y + 52, 24, "#047857", "center", 800);
      // apply button on the first card
      const sent = i === 0 && lt > 3.1;
      if (i === 0) {
        box(c, -235, y + 78, 210, 38, 19, sent ? "#10b981" : via);
        text(c, sent ? "נשלחה ✓" : "הגשת מועמדות", -130, y + 104, 20, "#fff", "center", 800);
      }
      c.restore();
    });
    const wage = ease((lt - 3.7) / 0.5);
    if (wage > 0) {
      c.save();
      c.globalAlpha = wage;
      c.translate(0, (1 - wage) * 30);
      box(c, -255, 160, 510, 70, 22, "#fef3c7");
      text(c, "שכר מינימום לגיל + 2 ₪, תמיד", 0, 206, 26, "#92400e", "center", 800);
      c.restore();
    }
    const [x, y] = path(lt, [[0, 160, 230], [2.4, 160, 230], [2.9, -140, -42], [3.4, -140, -42]]);
    cursor(c, x, y, pulse(lt, 3));
    void accent;
  },

  sos(c, lt, accent, via) {
    // pulsing siren
    const beat = 0.5 + 0.5 * Math.sin(lt * 7);
    c.beginPath();
    c.arc(215, -190, 44 + beat * 10, 0, Math.PI * 2);
    c.fillStyle = `rgba(244,63,94,${0.12 + 0.18 * beat})`;
    c.fill();
    c.beginPath();
    c.arc(215, -190, 30, 0, Math.PI * 2);
    c.fillStyle = "#f43f5e";
    c.fill();
    text(c, "!", 215, -177, 40, "#fff", "center", 900);
    text(c, "צריך מישהו עכשיו", 160, -178, 34, "#0f172a", "right", 800);
    const rq = ease((lt - 0.3) / 0.5);
    c.save();
    c.globalAlpha = rq;
    box(c, -255, -125, 510, 70, 22, "#f8fafc", "#e2e8f0");
    text(c, "המחשב לא נדלק והמבחן מחר", 235, -80, 26, "#1e293b", "right", 700);
    c.restore();
    // timer
    const secs = Math.min(9, Math.floor(Math.max(0, lt - 0.8) * 2.2));
    text(c, `נשלח לפני 0:0${secs}`, -255, -30, 21, "#e11d48", "left", 800);
    const people = [
      { n: "ספיר אברהם", r: "4.9 ★", at: 1.6 },
      { n: "מאיה טל", r: "4.5 ★", at: 2.5 },
      { n: "אריאל ביטון", r: "4.3 ★", at: 3.4 },
    ];
    people.forEach((p, i) => {
      const k = ease((lt - p.at) / 0.5);
      const y = 0 + i * 86 + (1 - k) * 40;
      c.save();
      c.globalAlpha = k;
      box(c, -255, y, 510, 74, 24, "#ffffff", "#ddd6fe");
      c.beginPath();
      c.arc(207, y + 37, 26, 0, Math.PI * 2);
      c.fillStyle = via;
      c.fill();
      text(c, p.n.slice(0, 1), 207, y + 47, 28, "#fff", "center", 800);
      text(c, p.n, 165, y + 33, 25, "#0f172a", "right", 800);
      text(c, `${p.r} · פנוי/ה עכשיו`, 165, y + 60, 19, "#059669", "right", 700);
      box(c, -240, y + 17, 130, 40, 20, via);
      text(c, "לדבר עכשיו", -175, y + 44, 19, "#fff", "center", 800);
      c.restore();
    });
    const [x, y] = path(lt, [[0, 200, 215], [3.9, 200, 215], [4.5, -175, 190]]);
    cursor(c, x, y, pulse(lt, 4.5));
    void accent;
  },

  learn(c, lt, accent, via) {
    text(c, "מסלול למידה", 255, -205, 36, "#0f172a", "right", 800);
    box(c, -255, -165, 510, 70, 22, "#f8fafc", "#e2e8f0");
    const goal = "לנגן גיטרה בהופעה";
    const n = Math.min(goal.length, Math.floor(Math.max(0, lt - 0.4) * 11));
    text(c, goal.slice(0, n) + (lt < 2 && Math.floor(lt * 3) % 2 === 0 ? "|" : ""), 235, -120, 28, "#1e293b", "right", 700);
    // progress bar
    const prog = 0.36 * ease((lt - 2.2) / 1.6);
    text(c, "התקדמות", 255, -52, 22, "#64748b", "right", 700);
    text(c, `${Math.round(prog * 100)}%`, -255, -52, 22, via, "left", 800);
    box(c, -255, -36, 510, 16, 8, "#e2e8f0");
    if (prog > 0) box(c, 255 - 510 * prog, -36, 510 * prog, 16, 8, via);
    const steps = ["לקנות גיטרה ולכוון אותה", "אקורדים ראשונים", "שיר שלם בלי להפסיק", "הופעה מול חברים"];
    steps.forEach((s, i) => {
      const k = ease((lt - 1.0 - i * 0.35) / 0.45);
      const y = 2 + i * 56 + (1 - k) * 30;
      const done = i < 2 && lt > 2.4 + i * 0.5;
      c.save();
      c.globalAlpha = k;
      box(c, -255, y, 510, 46, 16, done ? "#ecfdf5" : "#ffffff", done ? "#a7f3d0" : "#e2e8f0");
      c.beginPath();
      c.arc(227, y + 23, 14, 0, Math.PI * 2);
      c.fillStyle = done ? "#10b981" : "#e2e8f0";
      c.fill();
      if (done) text(c, "✓", 227, y + 31, 20, "#fff", "center", 900);
      text(c, s, 196, y + 31, 22, "#0f172a", "right", 700);
      c.restore();
    });
    const t = ease((lt - 4) / 0.5);
    if (t > 0) {
      c.save();
      c.globalAlpha = t;
      c.translate(0, (1 - t) * 20);
      box(c, -255, 222, 510, 36, 18, "#ede9fe");
      text(c, "המורה המתאים ביותר: 77% התאמה", 0, 247, 21, via, "center", 800);
      c.restore();
    }
    void accent;
  },

  reviews(c, lt, accent, via) {
    text(c, "ביקורת", 255, -205, 36, "#0f172a", "right", 800);
    for (let i = 0; i < 5; i++) {
      const t = ease((lt - 0.4 - i * 0.28) / 0.4);
      c.save();
      c.translate(180 - i * 90, -125);
      c.scale(0.5 + 0.5 * t, 0.5 + 0.5 * t);
      text(c, "★", 0, 28, 84, t > 0.5 ? "#fbbf24" : "#e2e8f0", "center", 800);
      c.restore();
    }
    box(c, -255, -60, 510, 92, 24, "#f8fafc", "#e2e8f0");
    const full = "מורה מצוין, מסביר בסבלנות ומגיע בזמן.";
    const n = Math.min(full.length, Math.floor(Math.max(0, lt - 1.6) * 16));
    text(c, full.slice(0, n), 235, -6, 24, "#1e293b", "right", 600);
    ["מקצועיות", "תקשורת", "דייקנות"].forEach((label, i) => {
      const y = 55 + i * 40;
      text(c, label, 255, y + 18, 22, "#334155");
      box(c, -255, y + 4, 340, 14, 7, "#e2e8f0");
      box(c, -255, y + 4, 340 * (0.88 + i * 0.05) * ease((lt - 3 - i * 0.2) / 0.6), 14, 7, "#10b981");
    });
    const t = ease((lt - 4.6) / 0.5);
    if (t > 0) {
      c.save();
      c.globalAlpha = t;
      c.translate(0, (1 - t) * 24);
      box(c, -255, 180, 420, 66, 30, "#ede9fe");
      text(c, "המורה: תודה רבה! 🙏", -45, 222, 28, via, "center", 700);
      c.restore();
    }
    void accent;
  },

  notifications(c, lt, accent, via) {
    text(c, "🔔 התראות", 255, -205, 36, "#0f172a", "right", 800);
    const count = Math.min(3, Math.floor(lt / 1.1));
    box(c, -255, -230, 64, 44, 22, count ? "#c026d3" : "#e2e8f0");
    text(c, String(count), -223, -198, 28, "#fff", "center", 800, "ltr");
    const items = [
      ["💬", "הודעה חדשה מנועה"],
      ["🎉", "המורה אישר את השיעור"],
      ["📚", "שיעורי בית חדשים"],
    ];
    items.forEach(([em, s], i) => {
      const t = ease((lt - 0.4 - i * 1.1) / 0.5);
      if (t <= 0) return;
      const y = -150 + i * 110;
      c.save();
      c.globalAlpha = t;
      c.translate((1 - t) * 160, 0);
      box(c, -255, y, 510, 96, 28, "#ffffff", "#e2e8f0");
      box(c, 185, y + 18, 60, 60, 18, i === 1 ? "#d1fae5" : i === 2 ? "#ffedd5" : "#ede9fe");
      text(c, em, 215, y + 62, 34, "#000", "center");
      text(c, s, 165, y + 58, 28, "#0f172a");
      c.restore();
    });
    void accent;
    void via;
  },

  search(c, lt, accent, via) {
    box(c, -255, -235, 510, 62, 31, "#f1f5f9", "#e2e8f0");
    const full = "מורה למתמטיקה";
    const n = Math.min(full.length, Math.floor(lt * 9));
    text(c, full.slice(0, n) + (Math.floor(lt * 3) % 2 === 0 && n < full.length ? "|" : ""), 225, -194, 30, "#1e293b");
    text(c, "🔍", -225, -192, 28, "#000", "center");
    const rows = [
      ["נ", "נועה כהן", "מתמטיקה 5 יחידות", 91],
      ["א", "איתי לוי", "מתמטיקה 4 יחידות", 84],
      ["מ", "מיה רוזן", "מתמטיקה, בגרות", 76],
    ] as const;
    rows.forEach(([ini, name, sub, pct], i) => {
      const t = seg(lt, 1.5 + i * 0.35, 0.6);
      if (t <= 0) return;
      const y = -150 + i * 112;
      c.save();
      c.globalAlpha = ease(t);
      c.translate((1 - ease(t)) * 120, 0);
      box(c, -255, y, 510, 98, 28, "#ffffff", "#e2e8f0");
      c.beginPath();
      c.arc(205, y + 49, 32, 0, Math.PI * 2);
      c.fillStyle = via;
      c.fill();
      text(c, ini, 205, y + 61, 34, "#fff", "center", 800);
      text(c, name, 155, y + 42, 30, "#0f172a");
      text(c, sub, 155, y + 78, 24, "#64748b", "right", 500);
      box(c, -235, y + 24, 130, 50, 25, via);
      text(c, `${Math.round(pct * ease((lt - 1.7 - i * 0.35) / 1))}% התאמה`, -170, y + 58, 22, "#fff", "center", 800);
      c.restore();
    });
    const [cx, cy] = path(lt, [[0, 120, 160], [0.8, 150, -200], [2.6, 60, -90], [3.5, 40, 120]]);
    cursor(c, cx, cy, pulse(lt, 2.6));
    void accent;
  },

  map(c, lt, accent, via) {
    box(c, -285, -251, 570, 516, 0, "#e7efe4");
    c.fillStyle = "#bcd9ec";
    c.beginPath();
    c.moveTo(-285, -251);
    c.lineTo(-170, -251);
    c.bezierCurveTo(-130, -100, -210, 60, -150, 265);
    c.lineTo(-285, 265);
    c.fill();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 12;
    [[-285, -60, 285, -20], [-60, -251, 40, 265], [120, -251, 90, 265], [-285, 120, 285, 90]].forEach(([a, b, d, e]) => {
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(d, e);
      c.stroke();
    });
    c.strokeStyle = "#f8d58a";
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(-285, 20);
    c.quadraticCurveTo(0, -80, 285, 40);
    c.stroke();
    // me
    c.fillStyle = "rgba(37,99,235,0.25)";
    c.beginPath();
    c.arc(10, 60, 30 + Math.sin(lt * 4) * 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#2563eb";
    c.strokeStyle = "#fff";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(10, 60, 13, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    const pins = [
      [-70, -120, "₪80 · ★ 4.9", "📚"],
      [140, -30, "₪100 · ★ 4.7", "⚽"],
      [-40, 150, "₪70 · ★ 5.0", "🎵"],
      [150, 160, "₪120 · ★ 4.6", "📷"],
      [-150, 20, "₪60 · ★ 4.8", "🧸"],
    ] as const;
    pins.forEach(([x, y, label, em], i) => {
      const t = seg(lt, 0.6 + i * 0.4, 0.7);
      if (t <= 0) return;
      const dy = -(1 - bounce(t)) * 220;
      c.save();
      c.globalAlpha = clamp(t * 3);
      c.translate(x, y + dy);
      c.shadowColor = "rgba(79,70,229,0.4)";
      c.shadowBlur = 16;
      box(c, -88, -26, 176, 52, 26, "#fff", via);
      c.shadowBlur = 0;
      text(c, em, 52, 10, 26, "#000", "center");
      text(c, label, -24, 9, 22, "#1e1b4b", "center", 800, "ltr");
      c.fillStyle = "#fff";
      c.beginPath();
      c.moveTo(-9, 26);
      c.lineTo(9, 26);
      c.lineTo(0, 40);
      c.fill();
      c.restore();
    });
    box(c, -255, 205, 510, 44, 22, "rgba(255,255,255,0.92)");
    text(c, "5 נותני שירות קרובים אליכם", 0, 235, 24, "#334155", "center");
    void accent;
  },

  trust(c, lt, accent, via) {
    const t = ease(lt / 2);
    c.lineWidth = 26;
    c.lineCap = "round";
    c.strokeStyle = "#e2e8f0";
    c.beginPath();
    c.arc(0, -75, 110, Math.PI * 0.8, Math.PI * 2.2);
    c.stroke();
    const g = c.createLinearGradient(-110, 0, 110, 0);
    g.addColorStop(0, "#f59e0b");
    g.addColorStop(1, "#10b981");
    c.strokeStyle = g;
    c.beginPath();
    c.arc(0, -75, 110, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * 0.87 * t);
    c.stroke();
    c.lineCap = "butt";
    text(c, String(Math.round(87 * t)), 0, -62, 86, via, "center", 800, "ltr");
    text(c, "ציון אמון", 0, -10, 28, "#64748b", "center", 600);
    const rows = [
      ["שיעורים שהושלמו", 0.9],
      ["דירוגים וביקורות", 0.85],
      ["זמן תגובה", 0.8],
      ["זהות מאומתת", 1],
    ] as const;
    rows.forEach(([label, v], i) => {
      const y = 35 + i * 52;
      const p = ease((lt - 1 - i * 0.35) / 0.8);
      text(c, label, 255, y + 24, 24, "#334155");
      box(c, -255, y + 8, 250, 18, 9, "#e2e8f0");
      box(c, -255, y + 8, 250 * v * p, 18, 9, i === 3 ? "#10b981" : via);
    });
    if (lt > 3) {
      c.save();
      c.globalAlpha = ease((lt - 3) / 0.4);
      box(c, 105, -250, 160, 46, 23, "#d1fae5");
      text(c, "✔ מאומת", 185, -218, 24, "#047857", "center", 800);
      c.restore();
    }
    void accent;
  },

  chat(c, lt, accent, via) {
    const bubble = (s: string, mine: boolean, y: number, t: number) => {
      if (t <= 0) return;
      c.save();
      c.globalAlpha = ease(t);
      c.translate(0, (1 - ease(t)) * 30);
      c.font = "700 28px Heebo, sans-serif";
      const w = Math.min(430, c.measureText(s).width + 56);
      const x = mine ? 255 - w : -255;
      box(c, x, y, w, 64, 30, mine ? via : "#f1f5f9");
      text(c, s, x + w / 2, y + 43, 28, mine ? "#fff" : "#0f172a", "center", 600);
      c.restore();
    };
    box(c, -285, -251, 570, 76, 0, "#f8fafc");
    c.beginPath();
    c.arc(225, -213, 26, 0, Math.PI * 2);
    c.fillStyle = via;
    c.fill();
    text(c, "נ", 225, -203, 28, "#fff", "center", 800);
    text(c, "נועה כהן", 180, -218, 28, "#0f172a");
    text(c, "מחוברת עכשיו", 180, -190, 20, "#10b981", "right", 600);
    bubble("כמה עולה שיעור?", true, -150, seg(lt, 0.4, 0.4));
    if (lt > 1.2 && lt < 2.2) {
      box(c, -255, -60, 110, 56, 28, "#f1f5f9");
      for (let k = 0; k < 3; k++) {
        c.fillStyle = `rgba(100,116,139,${0.4 + 0.6 * Math.max(0, Math.sin(lt * 9 - k))})`;
        c.beginPath();
        c.arc(-225 + k * 30, -32, 8, 0, Math.PI * 2);
        c.fill();
      }
    }
    bubble("80 ש״ח לשעה, אשמח להכיר 🙂", false, -66, seg(lt, 2.2, 0.4));
    bubble("מתי אפשר לקבוע?", true, 36, seg(lt, 3.6, 0.4));
    bubble("ביום ראשון ב-16:00 📅", false, 132, seg(lt, 5, 0.4));
    void accent;
  },

  book(c, lt, accent, via) {
    text(c, "הזמנת שיעור", 255, -205, 36, "#0f172a", "right", 800);
    const days = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳"];
    const pick = lt > 1.1 ? 2 : -1;
    days.forEach((d, i) => {
      const x = 215 - i * 106;
      const on = i === pick;
      box(c, x - 46, -160, 92, 92, 26, on ? via : "#f1f5f9");
      text(c, d, x, -126, 30, on ? "#fff" : "#334155", "center", 800);
      text(c, String(20 + i), x, -92, 26, on ? "#fff" : "#64748b", "center", 600, "ltr");
    });
    ["15:00", "16:00", "17:00"].forEach((s, i) => {
      const x = 170 - i * 170;
      const on = i === 1 && lt > 1.9;
      box(c, x - 70, -35, 140, 58, 29, on ? accent : "#f1f5f9", on ? via : undefined);
      text(c, s, x, 4, 28, on ? "#2a1458" : "#334155", "center", 700, "ltr");
    });
    const pressed = pulse(lt, 2.8);
    box(c, -255, 60, 510, 80, 40, via);
    text(c, "קבעו שיעור ←", 0, 112, 36, "#fff", "center", 800);
    const status = lt < 3 ? "" : lt < 4.2 ? "ממתין לאישור המורה ⏳" : lt < 5.4 ? "המורה אישר ✓" : "שולם ✓ אפשר להגיע 🎉";
    const col = lt < 4.2 ? ["#fef3c7", "#92400e"] : ["#d1fae5", "#047857"];
    if (status) {
      c.save();
      c.globalAlpha = ease((lt - 3) / 0.4);
      box(c, -255, 165, 510, 70, 35, col[0]);
      text(c, status, 0, 210, 30, col[1], "center", 800);
      c.restore();
    }
    const [x, y] = path(lt, [[0, 120, 200], [1, 110, -80], [1.8, 20, 0], [2.6, 0, 100], [3.4, 0, 100], [4, 80, 190]]);
    cursor(c, x, y, Math.max(pulse(lt, 1.1), pulse(lt, 1.9), pressed));
  },

  homework(c, lt, accent, via) {
    text(c, "שיעורי בית", 255, -205, 36, "#0f172a", "right", 800);
    box(c, -255, -170, 510, 110, 28, "#f8fafc", "#e2e8f0");
    text(c, "תרגילי משוואות עמוד 42", 225, -112, 30, "#0f172a");
    text(c, "ממורה: נועה כהן · עד יום חמישי", 225, -72, 22, "#64748b", "right", 500);
    text(c, "כמה היה קשה?", 255, -5, 28, "#0f172a");
    const picked = lt > 2.2 ? 4 : 0;
    for (let n = 1; n <= 5; n++) {
      const x = 205 - (n - 1) * 102;
      const on = n === picked;
      c.beginPath();
      c.arc(x, 62, 38, 0, Math.PI * 2);
      c.fillStyle = on ? via : "#f1f5f9";
      c.fill();
      text(c, String(n), x, 74, 36, on ? "#fff" : "#334155", "center", 800, "ltr");
    }
    box(c, -255, 135, 510, 76, 38, via);
    text(c, "סימנתי שעשיתי ✔", 0, 185, 32, "#fff", "center", 800);
    if (lt > 3.6) {
      c.save();
      c.globalAlpha = ease((lt - 3.6) / 0.4);
      box(c, -255, 135, 510, 76, 38, "#10b981");
      text(c, "הושלם · קושי 4 מתוך 5 ✓", 0, 185, 30, "#fff", "center", 800);
      c.restore();
    }
    const [x, y] = path(lt, [[0, 150, 190], [1.4, 100, 140], [2.1, -1 * 102 * 3 + 205, 62], [3.1, -60, 160], [3.5, -60, 170]]);
    cursor(c, x, y, Math.max(pulse(lt, 2.2), pulse(lt, 3.5)));
    void accent;
  },

  dashboard(c, lt, accent, via) {
    text(c, "לוח בקרה", 255, -205, 36, "#0f172a", "right", 800);
    const tiles = [
      ["הכנסה", 1260, "₪", "💰", "#d1fae5"],
      ["שיעורים", 14, "", "✅", "#ede9fe"],
      ["דירוג", 4.9, "★ ", "⭐", "#fef9c3"],
      ["תלמידים", 6, "", "👥", "#e0e7ff"],
    ] as const;
    tiles.forEach(([label, v, pre, em, bg], i) => {
      const x = i % 2 === 0 ? 5 : -255;
      const y = -165 + Math.floor(i / 2) * 118;
      const t = ease((lt - i * 0.25) / 1);
      box(c, x, y, 250, 106, 26, "#ffffff", "#e2e8f0");
      box(c, x + 190, y + 14, 46, 46, 14, bg);
      text(c, em, x + 213, y + 48, 26, "#000", "center");
      const shown = Number.isInteger(v) ? Math.round(v * t).toLocaleString("en-US") : (v * t).toFixed(1);
      text(c, `${pre}${shown}`, x + 175, y + 62, 40, "#0f172a", "right", 800, "ltr");
      text(c, label, x + 235, y + 92, 22, "#64748b", "right", 500);
    });
    const bars = [30, 45, 38, 60, 72, 90];
    bars.forEach((v, i) => {
      const h = v * 1.4 * ease((lt - 1.2 - i * 0.2) / 0.8);
      box(c, 205 - i * 80, 250 - h, 56, h, 12, i === 5 ? via : "#c4b5fd");
    });
    text(c, "הכנסות ב-6 חודשים", 255, 70 + 20, 22, "#64748b", "right", 600);
    void accent;
  },

  studio(c, lt, accent, via) {
    text(c, "סטודיו סרטונים", 255, -205, 36, "#0f172a", "right", 800);
    box(c, -255, -170, 510, 130, 24, "#f8fafc", "#e2e8f0");
    const full = "אני מסביר בסבלנות, ויחד נגיע להצלחה.";
    const n = Math.min(full.length, Math.floor(lt * 14));
    text(c, full.slice(0, n), 235, -110, 26, "#1e293b", "right", 600);
    ["🎙️ אישה", "🎙️ גבר"].forEach((s, i) => {
      const on = i === 0;
      box(c, 5 - i * 260, -22, 250, 56, 28, on ? via : "#f1f5f9");
      text(c, s, 130 - i * 260, 16, 26, on ? "#fff" : "#334155", "center", 700);
    });
    const t = ease((lt - 2) / 0.7);
    if (t > 0) {
      c.save();
      c.translate(0, 150);
      c.scale(0.7 + 0.3 * t, 0.7 + 0.3 * t);
      c.globalAlpha = t;
      const g = c.createLinearGradient(-120, -90, 120, 90);
      g.addColorStop(0, via);
      g.addColorStop(1, "#c026d3");
      box(c, -130, -100, 260, 190, 26, "#000");
      c.beginPath();
      c.roundRect(-130, -100, 260, 190, 26);
      c.fillStyle = g;
      c.fill();
      c.beginPath();
      c.arc(0, -15, 38, 0, Math.PI * 2);
      c.fillStyle = "rgba(255,255,255,0.9)";
      c.fill();
      c.fillStyle = via;
      c.beginPath();
      c.moveTo(-10, -35);
      c.lineTo(-10, 5);
      c.lineTo(22, -15);
      c.fill();
      box(c, -110, 40, 220, 36, 18, "rgba(8,8,32,0.6)");
      text(c, "אני מסביר בסבלנות...", 0, 65, 20, "#fff", "center", 600);
      c.restore();
    }
    const [x, y] = path(lt, [[0, 120, 190], [1, 100, -80], [1.9, 130, 10], [2.2, 130, 10]]);
    if (lt < 2.6) cursor(c, x, y, pulse(lt, 1.95));
    void accent;
  },
};
