// Vector characters. Local units: the hip is at (0,0), the head is about 265 above it.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const out = (k) => 1 - Math.pow(1 - clamp(k), 3);
export const inOut = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const back = (k) => { k = clamp(k) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };
export const seg = (t, a, b) => clamp((t - a) / (b - a));

export function rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } }
export function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } }
export function line(c, pts, w, col) { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.strokeStyle = col; c.stroke(); }
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

function elbow(a, h, l1, l2, dir) {
  const dx = h[0] - a[0], dy = h[1] - a[1]; const d = Math.min(l1 + l2 - 1, Math.hypot(dx, dy) || 1);
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), z = Math.sqrt(Math.max(0, l1 * l1 - k * k)); const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  return [a[0] + ux * k - uy * z * dir, a[1] + uy * k + ux * z * dir];
}

/* ---------- light: every figure is painted on its own layer, then shaded on one side and rim-lit on the other ---------- */
const LIGHT = { side: 1, rim: "#ffd9a0", rimA: 0.75, dark: "#2a0f66", darkA: 0.42, wash: "rgba(40,16,110,.16)" };
export const setLight = (o) => Object.assign(LIGHT, { side: 1, rim: "#ffd9a0", rimA: 0.75, dark: "#2a0f66", darkA: 0.42, wash: "rgba(40,16,110,.16)" }, o);
const pool = []; function layer(i, w, h) { const q = (pool[i] ??= document.createElement("canvas")); if (q.width < w || q.height < h) { q.width = Math.max(q.width, w); q.height = Math.max(q.height, h); } const x = q.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = "none"; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, q.width, q.height); return x; }
export function lit(c, [bx, by, bw, bh], unit, f, o = {}) {
  const L0 = { ...LIGHT, ...o }, m = c.getTransform(), cw = c.canvas.width, ch = c.canvas.height; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]]) { const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  x0 = Math.floor(Math.max(-40, x0)); y0 = Math.floor(Math.max(-40, y0)); x1 = Math.ceil(Math.min(cw + 40, x1)); y1 = Math.ceil(Math.min(ch + 40, y1)); const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return;
  const d = Math.hypot(m.a, m.b) * unit, l = layer(0, w, h); l.save(); l.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0); f(l); l.restore(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1;
  const edge = (col, dx, dy, blur, a, op) => { if (a <= 0) return; const e = layer(1, w, h); e.drawImage(l.canvas, 0, 0, w, h, 0, 0, w, h); e.globalCompositeOperation = "source-in"; e.fillStyle = col; e.fillRect(0, 0, w, h); e.globalCompositeOperation = "destination-out"; e.drawImage(l.canvas, 0, 0, w, h, dx * d, dy * d, w, h); l.save(); l.globalCompositeOperation = "source-atop"; l.globalAlpha = a; l.filter = `blur(${(blur * d).toFixed(1)}px)`; l.drawImage(e.canvas, 0, 0, w, h, 0, 0, w, h); l.restore(); if (op) return; };
  edge(L0.dark, L0.side * 26, -14, 13, L0.darkA); edge(L0.rim, -L0.side * 6, 5, 2, L0.rimA);
  l.save(); l.globalCompositeOperation = "source-atop"; const g = l.createLinearGradient(0, h * 0.35, 0, h); g.addColorStop(0, "rgba(40,16,110,0)"); g.addColorStop(1, L0.wash); l.fillStyle = g; l.fillRect(0, 0, w, h); l.restore();
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (o.cast) { c.shadowColor = o.cast[0]; c.shadowOffsetX = o.cast[1] * d; c.shadowOffsetY = o.cast[2] * d; c.shadowBlur = o.cast[3] * d; } c.drawImage(l.canvas, 0, 0, w, h, x0, y0, w, h); c.restore();
}

function hand(c, h, e, skin, open) {
  const a = Math.atan2(h[1] - e[1], h[0] - e[0]); c.save(); c.translate(h[0], h[1]); c.rotate(a); const sh = shade(skin, -0.12);
  if (open) { for (const [y, r, n] of [[-12, -0.24, 25], [-4.5, -0.07, 30], [4, 0.09, 29], [12, 0.26, 23]]) { c.save(); c.translate(6, y); c.rotate(r); line(c, [[0, 0], [n, 0]], 9.5, skin); c.restore(); } line(c, [[-4, h[0] < 0 ? 12 : -12], [10, h[0] < 0 ? 25 : -25]], 10, skin); c.beginPath(); c.ellipse(0, 0, 17, 18, 0, 0, 7); c.fillStyle = skin; c.fill(); }
  else { c.beginPath(); c.ellipse(4, 0, 20, 18, 0, 0, 7); c.fillStyle = skin; c.fill(); for (const y of [-7, 0, 7]) line(c, [[12, y], [21, y * 0.9]], 2.2, sh); line(c, [[-2, -13], [12, -17]], 9, skin); }
  c.restore();
}
function arm(c, p, side, h, fore) {
  const a = [side * 60, -160], e = elbow(a, h, 88, 84, side), col = shade(p.shirt, side < 0 ? -0.07 : -0.03); line(c, [a, e, h], 29, p.skin);
  if (p.sleeve === "short") { const u = [mix(a[0], e[0], 0.62), mix(a[1], e[1], 0.62)]; line(c, [a, u], 43, col); line(c, [[u[0] - 15, u[1] + 9], [u[0] + 15, u[1] + 9]], 3, shade(p.shirt, -0.2)); }
  else { const w = [mix(e[0], h[0], 0.72), mix(e[1], h[1], 0.72)], w0 = [mix(e[0], h[0], 0.66), mix(e[1], h[1], 0.66)]; line(c, [a, e, w0], 41, col); line(c, [w0, w], 35, shade(p.shirt, -0.2)); const m1 = [mix(a[0], e[0], 0.8), mix(a[1], e[1], 0.8)], m2 = [mix(e[0], h[0], 0.2), mix(e[1], h[1], 0.2)]; c.save(); c.globalAlpha *= 0.14; c.beginPath(); c.moveTo(...m1); c.quadraticCurveTo(...e, ...m2); c.lineWidth = 9; c.lineCap = "round"; c.strokeStyle = "#1c0a4a"; c.stroke(); c.restore(); }
  hand(c, h, e, p.skin, p.open5 ?? (h[1] < -170 && !p.guitar)); void fore;
}
export function guitar(c, wood = "#e08a2e") {
  c.save(); c.translate(-28, -38); c.rotate(-0.36);
  rr(c, 60, -13, 190, 26, 6, "#5a3422"); for (let i = 0; i < 7; i++) { c.fillStyle = "#c9a27e"; c.fillRect(88 + i * 22, -12, 3, 24); }
  c.save(); c.translate(262, 0); rr(c, -18, -21, 54, 42, 9, "#3f2417"); for (const y of [-25, 25]) for (const x of [-6, 10, 26]) circle(c, x, y, 5.5, "#e9e2d8"); c.restore();
  c.beginPath(); c.moveTo(78, 0); c.bezierCurveTo(82, -58, 34, -66, 4, -46); c.bezierCurveTo(-22, -84, -118, -86, -122, 0); c.bezierCurveTo(-118, 86, -22, 84, 4, 46); c.bezierCurveTo(34, 66, 82, 58, 78, 0); c.closePath();
  const wg = c.createLinearGradient(-120, -80, 60, 80); wg.addColorStop(0, shade(wood, 0.24)); wg.addColorStop(0.5, wood); wg.addColorStop(1, shade(wood, -0.28)); c.fillStyle = wg; c.fill(); c.lineWidth = 7; c.strokeStyle = shade("#a75a17", -0.1); c.stroke();
  c.save(); c.clip(); c.save(); c.globalAlpha *= 0.13; for (let i = -9; i < 10; i++) { c.beginPath(); c.moveTo(-130, i * 9); c.bezierCurveTo(-70, i * 9 + 7, 0, i * 9 - 6, 90, i * 9 + 3); c.lineWidth = 2.4; c.strokeStyle = "#3a1206"; c.stroke(); } c.restore(); c.globalAlpha *= 0.26; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-60, -62, 96, 34, 0.1, 0, 7); c.fill(); c.restore();
  circle(c, 16, 0, 25, "#3a1f12"); c.lineWidth = 4; c.strokeStyle = "#f6c784"; c.beginPath(); c.arc(16, 0, 29, 0, 7); c.stroke(); rr(c, -78, -24, 15, 48, 5, "#5a3422");
  for (let i = -2.5; i <= 2.5; i++) line(c, [[-70, i * 7], [258, i * 4]], 1.6, "#fff6e6"); c.restore();
}
function strands(c, list, col, w, a) { c.save(); c.globalAlpha *= a; c.lineWidth = w; c.lineCap = "round"; c.strokeStyle = col; for (const [x0, y0, x1, y1, x2, y2] of list) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); } c.restore(); }
function hairBack(c, p, t) {
  const dk = shade(p.hair, -0.22), q = Math.sin(t * 1.9 + (p.seed || 0)) * 5 - (p.tilt || 0) * 90, u = Math.sin(t * 2.7 + 1) * 3; c.fillStyle = dk;
  if (p.style === "long") { c.beginPath(); c.moveTo(-70, -288); c.bezierCurveTo(-104, -200, -100 + q * 0.5, -140, -88 + q, -86 + u); c.quadraticCurveTo(-58 + q, -70, -40 + q * 0.8, -92); c.quadraticCurveTo(0, -104, 40 + q * 0.8, -92); c.quadraticCurveTo(62 + q, -68, 90 + q, -90 - u); c.bezierCurveTo(100 + q * 0.5, -140, 104, -200, 70, -288); c.fill(); strands(c, [[-74, -250, -90, -170, -76 + q, -92], [-64, -240, -72, -160, -58 + q, -86], [76, -250, 92, -170, 78 + q, -94], [66, -240, 72, -160, 60 + q, -86]], shade(p.hair, 0.16), 4, 0.6); }
  if (p.style === "bun") { circle(c, 8 + q * 0.15, -354, 35, dk); strands(c, [[-16, -366, 6, -384, 30, -366], [-14, -350, 8, -368, 34, -350]], shade(p.hair, 0.3), 4, 0.5); line(c, [[-16, -330], [30, -330]], 9, "#ffb42e"); }
  if (p.style === "bob") { c.beginPath(); c.moveTo(-68, -292); c.bezierCurveTo(-96, -210, -86 + q * 0.4, -188, -62 + q * 0.6, -186 + u); c.lineTo(62 + q * 0.6, -186 - u); c.bezierCurveTo(86 + q * 0.4, -188, 96, -210, 68, -292); c.fill(); strands(c, [[-72, -270, -86, -220, -66 + q * 0.6, -194], [74, -270, 88, -220, 68 + q * 0.6, -194]], shade(p.hair, 0.2), 4, 0.6); }
}
function eye(c, x, y, s, p, lx, ly, lid) {
  const ink = "#24122f"; if (lid > 0.8) { c.beginPath(); if (p.closed || p.mouth > 0.5) c.arc(x, y + 5, 10.5, Math.PI + 0.35, -0.35); else c.arc(x, y - 5, 10.5, 0.35, Math.PI - 0.35); c.lineWidth = 4.6; c.lineCap = "round"; c.strokeStyle = ink; c.stroke(); return; }
  c.save(); c.beginPath(); c.ellipse(x, y, 11.5, 13 * (1 - lid * 0.9), 0, 0, 7); c.fillStyle = "#fff"; c.fill(); c.clip(); const ix = x + lx * 0.62, iy = y + ly * 0.85 + 0.6; circle(c, ix, iy, 8.6, p.eye || "#6b3d22"); circle(c, ix, iy + 2.4, 6, shade(p.eye || "#6b3d22", 0.24)); circle(c, ix, iy, 4.9, "#170b22"); circle(c, ix + 3, iy - 3.6, 2.9, "#fff"); circle(c, ix - 3.2, iy + 3.4, 1.5, "rgba(255,255,255,.8)"); c.fillStyle = "rgba(50,20,90,.2)"; c.fillRect(x - 14, y - 15, 28, 7); c.restore();
  const ry = 13 * (1 - lid * 0.9); c.beginPath(); c.ellipse(x, y, 12, ry + 0.5, 0, Math.PI + 0.12, -0.12); c.lineWidth = 4.2; c.lineCap = "round"; c.strokeStyle = ink; c.stroke(); if (p.lash !== false && !p.beard) line(c, [[x + s * 11, y - ry * 0.45], [x + s * 16, y - ry * 0.75]], 3.2, ink);
}
function head(c, p, t) {
  const ph = (t * 0.29 + (p.seed || 0) * 0.37) % 1, lid = p.closed ? 1 : ph < 0.042 ? Math.sin((ph / 0.042) * Math.PI) : p.squint || 0; const lx = (p.look?.[0] || 0) * 7, ly = (p.look?.[1] || 0) * 5, sk = p.skin, sd = shade(sk, -0.13), fx = lx * 0.7, fy = ly * 0.7;
  for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * 60 - lx * 0.4, -256, 12, 16, q * 0.15, 0, 7); c.fillStyle = sk; c.fill(); c.beginPath(); c.ellipse(q * 61 - lx * 0.4, -255, 6, 9, q * 0.15, 0, 7); c.fillStyle = sd; c.fill(); }
  c.beginPath(); c.moveTo(-60, -285); c.bezierCurveTo(-63, -226, -42, -198, 0, -196); c.bezierCurveTo(42, -198, 63, -226, 60, -285); c.bezierCurveTo(57, -347, -57, -347, -60, -285); const g = c.createRadialGradient(18, -280, 10, 0, -260, 96); g.addColorStop(0, shade(sk, 0.13)); g.addColorStop(0.65, sk); g.addColorStop(1, sd); c.fillStyle = g; c.fill();
  for (const q of [-1, 1]) { const b = c.createRadialGradient(q * 38 + fx, -231 + fy, 1, q * 38 + fx, -231 + fy, 17); b.addColorStop(0, "rgba(240,72,110,.42)"); b.addColorStop(1, "rgba(240,72,110,0)"); c.fillStyle = b; c.fillRect(q * 38 + fx - 18, -249 + fy, 36, 36); }
  if (p.freckles) for (const [x, y] of [[-30, -236], [-38, -232], [-24, -231], [30, -236], [38, -232], [24, -231]]) circle(c, x + fx, y + fy, 1.7, shade(sk, -0.3));
  const br = p.brow ?? (p.mouth < 0 ? -1 : p.open > 0.6 ? 0.8 : 0.15); for (const s of [-1, 1]) { const x = s * 24 + fx, y = -258 + fy; eye(c, x, y, s, p, lx, ly, lid); const up = br > 0 ? -br * 6 : 0, inn = br < 0 ? br * 7 : 0, wd = p.beard ? 6.4 : 4.8; c.beginPath(); c.moveTo(x - s * 13, y - 21 + up + inn + (br < 0 ? 1 : 2)); c.quadraticCurveTo(x, y - 28 + up + inn * 0.3, x + s * 14, y - 20 + up * 0.8 - inn * 0.5); c.lineWidth = wd; c.lineCap = "round"; c.strokeStyle = shade(p.hair, -0.12); c.stroke(); }
  c.beginPath(); c.moveTo(fx * 1.3 + 1, -250 + fy); c.quadraticCurveTo(fx * 1.3 + 9, -238 + fy, fx * 1.3 - 2, -236 + fy); c.lineWidth = 3.4; c.strokeStyle = shade(sk, -0.27); c.lineCap = "round"; c.stroke(); circle(c, fx * 1.3 + 3, -245 + fy, 2.4, "rgba(255,255,255,.35)");
  if (p.beard) { c.beginPath(); c.moveTo(-59, -262); c.bezierCurveTo(-58, -182, 58, -182, 59, -262); c.bezierCurveTo(50, -232, 36, -238, 22, -236); c.quadraticCurveTo(fx, -243 + fy, -22, -236); c.bezierCurveTo(-36, -238, -50, -232, -59, -262); c.fillStyle = shade(p.hair, 0.04); c.fill(); strands(c, [[-40, -224, -34, -206, -20, -200], [40, -224, 34, -206, 20, -200], [-8, -204, 0, -200, 8, -204]], shade(p.hair, 0.3), 2.4, 0.5); }
  const m = p.mouth ?? 1, my = -221 + fy, o = p.open || 0; c.lineCap = "round";
  if (o > 0.08) { const wd = 16 - o * 2, dp = 5 + 19 * o; c.save(); c.beginPath(); c.moveTo(-wd + fx, my - 4); c.quadraticCurveTo(fx, my - 1, wd + fx, my - 4); c.quadraticCurveTo(wd * 0.8 + fx, my + dp, fx, my + dp); c.quadraticCurveTo(-wd * 0.8 + fx, my + dp, -wd + fx, my - 4); c.closePath(); c.fillStyle = "#6b1734"; c.fill(); c.clip(); if (o > 0.34) rr(c, -13 + fx, my - 6, 26, 3 + 6 * o, 3, "#fff"); c.beginPath(); c.ellipse(fx, my + dp + 1, 10, 7, 0, 0, 7); c.fillStyle = "#f2708b"; c.fill(); c.restore(); c.beginPath(); c.moveTo(-wd - 1 + fx, my - 5); c.quadraticCurveTo(fx, my - 1, wd + 1 + fx, my - 5); c.lineWidth = 3.2; c.strokeStyle = shade(sk, -0.45); c.stroke(); }
  else { c.beginPath(); c.moveTo(-14 + fx, my - m * 3.5); c.quadraticCurveTo(fx, my + m * 9.5, 14 + fx, my - m * 3.5); if (p.beard) { c.lineWidth = 9; c.strokeStyle = sk; c.stroke(); } c.lineWidth = 4.2; c.strokeStyle = shade(sk, -0.5); c.stroke(); if (m > 0) { c.globalAlpha *= 0.5; line(c, [[-17 + fx, my - 6], [-15 + fx, my - 3]], 2.6, shade(sk, -0.35)); line(c, [[17 + fx, my - 6], [15 + fx, my - 3]], 2.6, shade(sk, -0.35)); c.globalAlpha /= 0.5; } }
  const hs = Math.sin(t * 2.3 + (p.seed || 0)) * 1.6; const hg = c.createLinearGradient(0, -368, 0, -256); hg.addColorStop(0, shade(p.hair, 0.15)); hg.addColorStop(0.5, p.hair); hg.addColorStop(1, shade(p.hair, -0.14)); c.fillStyle = hg; c.beginPath();
  if (p.style === "short") { c.moveTo(-66, -262); c.bezierCurveTo(-84, -350, -34, -372, 2, -360); c.bezierCurveTo(20 + hs, -384, 88, -350, 66, -262); c.bezierCurveTo(62, -290, 56, -304, 42, -308); c.bezierCurveTo(12, -290, -22, -298, -44, -314); c.bezierCurveTo(-58, -302, -62, -288, -66, -262); }
  else if (p.style === "curly") { for (const [x, y, r] of [[-54, -302, 25], [-38, -332, 28], [-2, -346, 31], [34, -334, 28], [54, -302, 25], [-61, -278, 17], [61, -278, 17], [-26, -316, 21], [6, -320, 23], [32, -314, 20]]) { const j = Math.sin(t * 2.4 + x) * 1.4; c.moveTo(x + r + j, y); c.arc(x + j, y, r, 0, 7); } }
  else { c.moveTo(-68, -250); c.bezierCurveTo(-90, -352, -36, -368, 0, -365); c.bezierCurveTo(36, -368, 90, -352, 68, -250); c.bezierCurveTo(66, -292, 46, -312, 14 + hs, -326); c.bezierCurveTo(-6 + hs, -300, -50, -292, -68, -250); }
  c.fill(); const hi = shade(p.hair, 0.36);
  if (p.style === "curly") for (const [x, y, r] of [[-54, -302, 15], [-38, -334, 17], [-2, -348, 19], [34, -336, 17], [54, -302, 14], [6, -320, 12]]) { c.save(); c.globalAlpha *= 0.4; c.beginPath(); c.arc(x, y, r, 3.6, 5.4); c.lineWidth = 4; c.strokeStyle = hi; c.stroke(); c.restore(); }
  else { strands(c, [[-50, -318, -40, -350, -6, -352], [-40, -314, -28, -340, 2, -342], [22, -350, 52, -344, 62, -304], [20, -340, 44, -334, 54, -304]], hi, 3.4, 0.42); c.save(); c.globalAlpha *= 0.3; c.beginPath(); c.moveTo(16, -354); c.quadraticCurveTo(44, -350, 54, -326); c.lineWidth = 9; c.strokeStyle = "#fff"; c.globalAlpha *= 0.6; c.stroke(); c.restore(); }
  if (p.hat) { c.beginPath(); for (const [x, y, r] of [[-37, -376, 31], [0, -392, 38], [38, -376, 31]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fillStyle = "#fff"; c.fill(); strands(c, [[-18, -392, -22, -372, -18, -356], [18, -392, 22, -372, 18, -356]], "#b9b1d6", 3.5, 0.7); rr(c, -58, -356, 116, 34, 12, "#fff"); rr(c, -58, -332, 116, 10, 5, "#dcd5ee"); }
}
export function person(c, x, y, s, p, t, o = {}) { c.save(); c.translate(x, y); c.scale(s * (p.flip ? -1 : 1), s); lit(c, p.guitar ? [-250, -450, 590, 720] : [-215, -450, 430, 720], s, (l) => figure(l, p, t), { ...o, side: (o.side ?? LIGHT.side) * (p.flip ? -1 : 1) }); c.restore(); }
function figure(c, p, t) {
  const br = Math.sin(t * 2.2 + (p.seed || 0)) * 2.4; c.lineCap = "round"; const pd = shade(p.pants, -0.16), so = shade(p.shoes || "#fff", -0.22);
  const shoe = (X, Y, w = 68) => { rr(c, X, Y, w, 35, [18, 20, 9, 9], p.shoes || "#fff"); rr(c, X - 1, Y + 26, w + 2, 10, 5, so); for (const q of [0, 9]) line(c, [[X + w * 0.38 + q, Y + 8], [X + w * 0.5 + q, Y + 14]], 3, so); };
  if (!p.half) {
    if (p.sit) { line(c, [[30, 6], [66, 46], [58, 176]], 52, pd); line(c, [[-30, 6], [-66, 46], [-58, 176]], 52, p.pants); strands(c, [[-84, 40, -70, 56, -48, 50], [-82, 54, -70, 66, -54, 62], [48, 50, 70, 58, 86, 42]], "#140a3c", 3, 0.3); const tap = p.guitar ? Math.max(0, Math.sin(t * 9.5)) * 5 : 0; line(c, [[-80, 172], [-36, 172]], 9, shade(p.pants, 0.2)); line(c, [[36, 172], [80, 172]], 9, shade(p.pants, 0.06)); shoe(-100, 178 - tap); shoe(32, 178); }
    else { const w = p.walk ? Math.sin(p.walk) * 34 : 0; line(c, [[30, 6], [32 - w * 0.4, 110], [32 - w, 212]], 50, pd); line(c, [[-30, 6], [-32 + w * 0.4, 110], [-32 + w, 212]], 50, p.pants); strands(c, [[-52, 108, -36, 116, -16, 110], [16, 110, 34, 118, 52, 108]], "#140a3c", 3, 0.28); line(c, [[-52 + w, 208], [-12 + w, 208]], 9, shade(p.pants, 0.18)); line(c, [[12 - w, 208], [52 - w, 208]], 9, shade(p.pants, 0.04)); shoe(-66 + w, 212); shoe(-2 - w, 212); }
  }
  c.translate(0, br); c.rotate(p.lean || 0); const hr = p.tilt || 0; const H = (f) => { c.save(); c.translate(0, -200); c.rotate(hr); c.translate(0, 200 + (p.bob || 0)); f(); c.restore(); };
  H(() => hairBack(c, p, t));
  const sw = Math.sin(t * 2.4 + (p.seed || 0)) * 3.2 - (p.tilt || 0) * 34 + (p.walk ? Math.sin(p.walk) * 7 : 0), sv = Math.sin(t * 3.1 + 1) * 2; // the hem swings with the movement
  const body = () => { c.beginPath(); c.moveTo(-30, -190); c.bezierCurveTo(-74, -186, -80, -160, -78, -130); c.bezierCurveTo(-70, -70, -66 + sw * 0.4, -30, -65 + sw, 20 + sv); c.quadraticCurveTo(sw, 38, 65 + sw, 20 - sv); c.bezierCurveTo(66 + sw * 0.4, -30, 70, -70, 78, -130); c.bezierCurveTo(80, -160, 74, -186, 30, -190); c.closePath(); };
  body(); const sg = c.createLinearGradient(-70, -190, 70, 30); sg.addColorStop(0, shade(p.shirt, -0.05)); sg.addColorStop(0.55, shade(p.shirt, 0.08)); sg.addColorStop(1, shade(p.shirt, -0.12)); c.fillStyle = sg; c.fill(); c.save(); body(); c.clip(); if (p.stripes) for (let i = 0; i < 5; i++) { c.fillStyle = p.stripes; c.fillRect(-100, -160 + i * 40, 200, 13); }
  if (p.knit) for (let y = -150; y < 10; y += 17) for (let x = -72 + ((y / 17) % 2 ? 9 : 0); x < 76; x += 18) line(c, [[x - 4, y - 3], [x, y + 2], [x + 4, y - 3]], 2.2, shade(p.shirt, -0.14)); line(c, [[-80 + sw, 14 + sv], [sw, 32], [80 + sw, 14 - sv]], 12, shade(p.shirt, -0.16)); strands(c, [[-62, -110, -46, -70, -54, -20], [60, -110, 44, -60, 54, -14], [-30, -10, 0, 6, 34, -8]], "#1c0a4a", 4, 0.14); c.restore();
  line(c, [[0, -208], [0, -184]], 38, shade(p.skin, -0.16)); c.beginPath(); c.ellipse(0, -188, 29, 14, 0, 0, Math.PI); c.fillStyle = shade(p.skin, -0.1); c.fill(); c.beginPath(); c.ellipse(0, -189, 31, 16, 0, 0.1, Math.PI - 0.1); c.lineWidth = 7; c.strokeStyle = shade(p.shirt, -0.18); c.stroke();
  if (p.buttons) { line(c, [[0, -172], [0, 24]], 3, shade(p.shirt, -0.24)); for (let i = 0; i < 4; i++) circle(c, 0, -146 + i * 46, 4.5, "#f4efe6"); }
  if (p.apron) { c.beginPath(); c.moveTo(-38, -130); c.lineTo(38, -130); c.lineTo(62 + sw * 1.8, 62 - sv); c.quadraticCurveTo(sw * 2.2, 82, -62 + sw * 1.8, 62 + sv); c.closePath(); c.fillStyle = p.apron; c.fill(); line(c, [[-38, -130], [-30, -186]], 8, p.apron); line(c, [[38, -130], [30, -186]], 8, p.apron); rr(c, -30, -46, 60, 44, 9, shade(p.apron, -0.14)); line(c, [[-30, -38], [30, -38]], 3, shade(p.apron, 0.4)); line(c, [[-38, -124], [38, -124]], 4, shade(p.apron, 0.3)); }
  H(() => head(c, p, t));
  if (p.guitar) { c.save(); body(); c.clip(); c.globalAlpha *= 0.28; c.fillStyle = "#1c0a4a"; c.beginPath(); c.ellipse(-34, -14, 108, 62, -0.36, 0, 7); c.fill(); c.restore(); guitar(c, p.wood); }
  if (p.hold) p.hold(c);
  arm(c, p, -1, p.L || [-86, 6]); arm(c, p, 1, p.R || [86, 6]);
}
export const strum = (t, sp = 9, on = 1) => ({ L: [-22 + Math.sin(t * sp) * 7 * on, -36 + Math.sin(t * sp) * 24 * on], R: [122 + Math.sin(t * 1.9) * 16 * on, -92 - Math.sin(t * 1.9) * 6 * on] });

export const noa = { skin: "#f3c19d", hair: "#5b2c1b", style: "long", shirt: "#ffb42e", pants: "#3b4fc4", shoes: "#ffffff", seed: 1, knit: true, freckles: true, eye: "#4f7d3a" };
export const yuval = { skin: "#d9996c", hair: "#2a1d1a", style: "short", beard: true, shirt: "#1fae9a", pants: "#39324f", shoes: "#f4efe6", seed: 2, buttons: true, eye: "#5a3218", wood: "#b9532a" };
export const brother = { skin: "#f0b98f", hair: "#5b2c1b", style: "curly", shirt: "#f5f1ff", pants: "#31407f", shoes: "#ff6b57", apron: "#d6336c", sleeve: "short", seed: 3 };
export const mom = { skin: "#eebb95", hair: "#7a3c22", style: "bob", shirt: "#e5487d", pants: "#352a63", shoes: "#ffd166", seed: 4, eye: "#3d6d94" };
export const sitter = { skin: "#8d5a3b", hair: "#1f1720", style: "bun", shirt: "#7c5cff", pants: "#2d3a6b", shoes: "#fff", seed: 5 };
export const kid = { skin: "#f3c19d", hair: "#a5562a", style: "curly", shirt: "#35b6ff", pants: "#ff8a4c", shoes: "#fff", seed: 6, stripes: "#ffffff" };
