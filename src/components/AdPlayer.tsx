"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Gender } from "@/lib/gender";
import { drawDemo } from "@/components/adDemos";
import { themes, type Scene, type VideoScript } from "@/lib/video";

// Animated promo video rendered live on a canvas: moving gradient scene, floating particles,
// springy headline, Hebrew subtitles that highlight the spoken word, and natural narration.

const W = 720;
const H = 1280;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const back = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

type Theme = (typeof themes)[keyof typeof themes];

function wrap(ctx: CanvasRenderingContext2D, words: string[], maxWidth: number): string[][] {
  const lines: string[][] = [];
  let line: string[] = [];
  for (const w of words) {
    if (line.length && ctx.measureText([...line, w].join(" ")).width > maxWidth) {
      lines.push(line);
      line = [w];
    } else line.push(w);
  }
  if (line.length) lines.push(line);
  return lines;
}

function wordStarts(text: string): number[] {
  return [...text.matchAll(/\S+/g)].map((m) => m.index ?? 0);
}

function background(ctx: CanvasRenderingContext2D, th: Theme, time: number) {
  const a = time * 0.15;
  const g = ctx.createLinearGradient(W / 2 + Math.cos(a) * W, H / 2 + Math.sin(a) * H, W / 2 - Math.cos(a) * W, H / 2 - Math.sin(a) * H);
  g.addColorStop(0, th.from);
  g.addColorStop(0.5, th.via);
  g.addColorStop(1, th.to);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const blobs: [number, number, number, string, number][] = [
    [0.2, 0.18, 520, th.accent, 0.3],
    [0.88, 0.5, 460, "#ffffff", 0.18],
    [0.3, 0.92, 520, th.from, 0.55],
  ];
  blobs.forEach(([bx, by, r, color, al], i) => {
    const x = W * bx + Math.sin(time * 0.35 + i * 2) * 90;
    const y = H * by + Math.cos(time * 0.3 + i * 1.3) * 110;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rgba(color, al));
    rg.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  });

  for (let i = 0; i < 34; i++) {
    const speed = 18 + (i % 5) * 11;
    const y = H - ((time * speed + i * 91) % (H + 40));
    const x = ((i * 137.5) % W) + Math.sin(time * 0.8 + i) * 22;
    ctx.fillStyle = `rgba(255,255,255,${0.12 + 0.25 * (0.5 + 0.5 * Math.sin(time * 2 + i))})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
}

function logo(ctx: CanvasRenderingContext2D, th: Theme) {
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.roundRect(W / 2 - 120, 52, 240, 66, 33);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(W / 2 - 104, 62, 46, 46, 14);
  ctx.fill();
  ctx.direction = "ltr";
  ctx.textAlign = "center";
  ctx.fillStyle = th.via;
  ctx.font = "800 30px Heebo, sans-serif";
  ctx.fillText("N", W / 2 - 81, 96);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.font = "800 36px Heebo, sans-serif";
  ctx.fillText("NearMe+", W / 2 - 42, 98);
  ctx.textAlign = "center";
  ctx.direction = "rtl";
}

function visual(ctx: CanvasRenderingContext2D, th: Theme, script: VideoScript, idx: number, scene: Scene, lt: number, time: number, imgs: Map<string, HTMLImageElement>) {
  const cx = W / 2;
  const last = idx === script.scenes.length - 1;
  const pop = back(lt / 0.8);

  if (scene.demo) {
    drawDemo(ctx, scene.demo, lt, time, th.accent, th.via, cx, pop);
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    return;
  }

  if (scene.montage?.length) {
    // Fast collage of all the screenshots: three tilted cards that keep cycling.
    const n = scene.montage.length;
    const cycle = Math.floor(lt * 1.5);
    const t = (lt * 1.5) % 1;
    [2, 0, 1].forEach((k) => {
      const im = imgs.get(scene.montage![(cycle + k) % n]);
      if (!im || !im.naturalWidth) return;
      const x = (k - 1) * 175;
      const rot = (k - 1) * 0.13 + Math.sin(time + k) * 0.01;
      const lift = k === 1 ? ease(t) * -10 : 0;
      ctx.save();
      ctx.translate(cx + x, 400 + Math.abs(k - 1) * 22 + lift);
      ctx.rotate(rot);
      const sc = k === 1 ? 0.92 + 0.08 * pop : 0.82;
      ctx.scale(sc, sc);
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 40;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(-150, -230, 300, 460, 30);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.roundRect(-142, -222, 284, 444, 24);
      ctx.clip();
      const s2 = 284 / im.naturalWidth;
      ctx.drawImage(im, -142, -222, 284, im.naturalHeight * s2);
      ctx.restore();
    });
    return;
  }

  const shot = scene.shot ? imgs.get(scene.shot) : undefined;
  if (shot && shot.naturalWidth && idx > 0 && !last) {
    // Real screenshot of the site in a floating card, slowly panning.
    const bw = 560;
    const bh = 500;
    const sc = bw / shot.naturalWidth;
    const drawH = shot.naturalHeight * sc;
    const pan = Math.max(0, drawH - bh) * ease(lt / Math.max(2, scene.seconds));
    ctx.save();
    ctx.translate(cx, 400 + Math.sin(time * 1.4) * 6);
    ctx.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop);
    ctx.rotate(Math.sin(time * 0.8) * 0.012);
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 50;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-bw / 2 - 8, -bh / 2 - 8, bw + 16, bh + 16, 38);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 30);
    ctx.clip();
    ctx.drawImage(shot, -bw / 2, -bh / 2 - pan, bw, drawH);
    ctx.restore();
    return;
  }

  if (idx === 0 && script.intro === "logo") {
    ctx.save();
    ctx.translate(cx, 400 + Math.sin(time * 1.6) * 6);
    ctx.scale(pop, pop);
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.roundRect(-130, -130, 260, 260, 70);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = th.via;
    ctx.direction = "ltr";
    ctx.font = "800 190px Heebo, sans-serif";
    ctx.fillText("N+", 0, 66);
    ctx.direction = "rtl";
    ctx.restore();
    return;
  }

  if (idx === 0) {
    // Intro: avatar with pulsing rings.
    for (let k = 0; k < 2; k++) {
      const ph = ((time * 0.5 + k * 0.5) % 1);
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - ph)})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, 410, 170 + ph * 90, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, 410 + Math.sin(time * 1.6) * 6);
    ctx.scale(pop, pop);
    const ag = ctx.createLinearGradient(-150, -150, 150, 150);
    ag.addColorStop(0, "#ffffff");
    ag.addColorStop(1, th.accent);
    ctx.fillStyle = ag;
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = th.via;
    ctx.font = "800 170px Heebo, sans-serif";
    ctx.fillText(script.name.slice(0, 1), 0, 58);
    ctx.font = "84px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(scene.emoji, 112, 130 + Math.sin(time * 3) * 5);
    ctx.restore();
    return;
  }

  if (scene.big) {
    // Price scene: the number counts up.
    const num = scene.big.match(/\d+/);
    const shown = num ? scene.big.replace(num[0], String(Math.round(Number(num[0]) * ease(lt / 1.1)))) : scene.big;
    ctx.save();
    ctx.translate(cx, 470);
    ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 30;
    ctx.font = "800 210px Heebo, sans-serif";
    ctx.direction = "ltr";
    ctx.fillText(shown, 0, 0);
    ctx.direction = "rtl";
    ctx.shadowBlur = 0;
    if (num) {
      ctx.fillStyle = th.accent;
      ctx.font = "700 54px Heebo, sans-serif";
      ctx.fillText("לשעה", 0, 76);
    }
    ctx.restore();
    return;
  }

  if (last) {
    ctx.save();
    ctx.translate(cx, 460);
    const s = 1 + 0.05 * Math.sin(time * 5);
    ctx.scale(pop * s, pop * s);
    ctx.shadowColor = rgba(th.accent, 0.8);
    ctx.shadowBlur = 50;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-240, -70, 480, 140, 70);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = th.via;
    ctx.font = "800 62px Heebo, sans-serif";
    ctx.fillText(script.cta ?? "קבעו שיעור ←", 0, 22, 440);
    ctx.restore();
    ctx.font = "120px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(scene.emoji, cx, 300 + Math.sin(time * 2.5) * 10);
    return;
  }

  // Generic scene: glowing disc with the emoji and orbiting sparkles.
  const glow = ctx.createRadialGradient(cx, 400, 0, cx, 400, 260);
  glow.addColorStop(0, "rgba(255,255,255,0.4)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 130, W, 540);
  ctx.save();
  ctx.translate(cx, 400 + Math.sin(time * 1.8) * 9);
  ctx.scale(pop, pop);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "150px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
  ctx.fillText(scene.emoji, 0, 52);
  for (let k = 0; k < 3; k++) {
    const ang = time * 0.9 + (k * Math.PI * 2) / 3;
    ctx.fillStyle = th.accent;
    ctx.font = "800 40px Heebo, sans-serif";
    ctx.fillText("✦", Math.cos(ang) * 215, Math.sin(ang) * 215 + 14);
  }
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, script: VideoScript, starts: number[], time: number, charPos: number | null, imgs: Map<string, HTMLImageElement>) {
  const th = themes[script.theme];
  let idx = 0;
  while (idx < script.scenes.length - 1 && time >= starts[idx + 1]) idx++;
  const scene = script.scenes[idx];
  const lt = Math.min(Math.max(time - starts[idx], 0), scene.seconds);
  const p = lt / scene.seconds;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.globalAlpha = 1;

  background(ctx, th, time);

  // A ring bursts out at the start of every scene.
  if (lt < 0.9) {
    ctx.strokeStyle = `rgba(255,255,255,${0.45 * (1 - lt / 0.9)})`;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(W / 2, 400, ease(lt / 0.9) * 900, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Slow camera push and a gentle sway on the visual.
  ctx.save();
  const zoom = 1 + 0.06 * p;
  ctx.translate(W / 2, 400);
  ctx.rotate(Math.sin(time * 0.6) * 0.006);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -400);
  visual(ctx, th, script, idx, scene, lt, time, imgs);
  ctx.restore();
  logo(ctx, th);

  // Confetti on the last scene.
  if (idx === script.scenes.length - 1 && lt > 0.2) {
    const colors = [th.accent, "#ffffff", "#f472b6", "#34d399", "#fbbf24"];
    for (let i = 0; i < 70; i++) {
      const fall = (lt - 0.2) * (140 + (i % 7) * 45);
      const y = ((i * 53) % 500) + fall - 120;
      if (y > H) continue;
      const x = ((i * 97) % W) + Math.sin(time * 2.5 + i) * 28;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * (2 + (i % 5)) + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-6, -3, 12, 6);
      ctx.restore();
    }
  }

  // Kinetic headline: each word springs in, one after another.
  {
    const words = scene.title.split(/\s+/);
    ctx.font = "800 80px Heebo, sans-serif";
    const sp = ctx.measureText(" ").width;
    const ws = words.map((w) => ctx.measureText(w).width);
    const total = ws.reduce((x, y) => x + y, 0) + sp * (words.length - 1);
    const fit = Math.min(1, (W - 90) / total);
    ctx.save();
    ctx.translate(W / 2, 710);
    ctx.scale(fit, fit);
    let right = total / 2;
    words.forEach((w, i) => {
      const hp = clamp((lt - 0.1 - i * 0.13) / 0.5);
      ctx.save();
      ctx.translate(right - ws[i] / 2, (1 - back(hp)) * 70);
      ctx.rotate((1 - ease(hp)) * 0.2 * (i % 2 ? 1 : -1));
      ctx.globalAlpha = ease(hp);
      ctx.fillStyle = "#fff";
      ctx.font = "800 80px Heebo, sans-serif";
      ctx.shadowColor = "rgba(0,0,0,0.3)";
      ctx.shadowBlur = 22;
      ctx.textAlign = "center";
      ctx.fillText(w, 0, 0);
      ctx.restore();
      right -= ws[i] + sp;
    });
    ctx.fillStyle = th.accent;
    const barW = 190 * ease((lt - 0.5) / 0.5);
    ctx.beginPath();
    ctx.roundRect(-barW / 2, 30, barW, 10, 5);
    ctx.fill();
    ctx.restore();
  }

  // Subtitles: caption card, the spoken word is highlighted.
  const words = scene.text.split(/\s+/);
  const starts2 = wordStarts(scene.text);
  ctx.font = "700 46px Heebo, sans-serif";
  const lines = wrap(ctx, words, W - 150);
  const lineH = 72;
  const boxH = lines.length * lineH + 50;
  const boxY = 1135 - boxH;
  const slide = 1 - ease(lt / 0.5);
  ctx.save();
  ctx.translate(0, slide * 70);
  ctx.globalAlpha = 1 - slide;
  ctx.fillStyle = "rgba(8,8,32,0.6)";
  ctx.beginPath();
  ctx.roundRect(36, boxY, W - 72, boxH, 38);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  ctx.stroke();

  let current: number;
  if (charPos !== null && !scene.say && !/[A-Za-z]/.test(scene.text)) current = starts2.filter((s) => s <= charPos).length - 1;
  else if (scene.wt && scene.wt.length === words.length) {
    // Word times measured from the narration audio (seconds), narration starts 0.3s into the scene.
    current = 0;
    scene.wt.forEach((w, i) => {
      if (lt >= w + 0.25) current = i;
    });
  } else current = Math.floor(ease(p / 0.92) * words.length);
  current = Math.min(current, words.length - 1);

  let wi = 0;
  const space = ctx.measureText(" ").width;
  lines.forEach((line, li) => {
    const widths = line.map((w) => ctx.measureText(w).width);
    const total = widths.reduce((a, b) => a + b, 0) + space * (line.length - 1);
    let right = W / 2 + total / 2;
    const baseY = boxY + 25 + lineH * li + 52;
    line.forEach((w, k) => {
      if (wi === current) {
        ctx.fillStyle = th.accent;
        ctx.beginPath();
        ctx.roundRect(right - widths[k] - 10, baseY - 46, widths[k] + 20, 62, 16);
        ctx.fill();
      }
      ctx.textAlign = "right";
      ctx.fillStyle = wi === current ? "#2a1458" : wi < current ? "#ffffff" : "rgba(255,255,255,0.5)";
      ctx.direction = /^[A-Za-z]/.test(w) ? "ltr" : "rtl";
      ctx.textAlign = ctx.direction === "ltr" ? "left" : "right";
      ctx.fillText(w, ctx.direction === "ltr" ? right - widths[k] : right, baseY);
      ctx.direction = "rtl";
      right -= widths[k] + space;
      wi++;
    });
  });
  ctx.restore();
  ctx.textAlign = "center";
  ctx.globalAlpha = 1;

  // Footer: name and a segmented progress bar (one segment per scene).
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "600 30px Heebo, sans-serif";
  if (script.name || script.profession) ctx.fillText(`${script.name} · ${script.profession}`, W / 2, 1182);
  const total = starts[starts.length - 1] + script.scenes[script.scenes.length - 1].seconds;
  const barLeft = 60;
  const barWidth = W - 120;
  script.scenes.forEach((sc, i) => {
    const segW = (sc.seconds / total) * barWidth - 6;
    const x = W - barLeft - ((starts[i] / total) * barWidth + segW + 6) + 6;
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.roundRect(x, 1218, segW, 8, 4);
    ctx.fill();
    const fill = clamp((time - starts[i]) / sc.seconds);
    if (fill > 0) {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(x + segW * (1 - fill), 1218, segW * fill, 8, 4);
      ctx.fill();
    }
  });

  // Colored swipe across the screen at the start of each scene.
  if (lt < 0.45) {
    const k = lt / 0.45;
    const x = W + 200 - (W + 500) * ease(k);
    ctx.save();
    ctx.fillStyle = rgba(th.accent, 0.55 * (1 - k));
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 280, 0);
    ctx.lineTo(x + 120, H);
    ctx.lineTo(x - 160, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Swipe-in flash at the start of each scene.
  if (lt < 0.35) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - lt / 0.35)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Soft vignette.
  const vg = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 880);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

// Picks the most natural Hebrew voice for the requested gender.
// Voice quality score: neural "Online (Natural)" voices sound human; old offline voices sound robotic.
const quality = (v: SpeechSynthesisVoice) =>
  (/natural|neural/i.test(v.name) ? 100 : 0) + (/online/i.test(v.name) ? 40 : 0) + (/microsoft|google/i.test(v.name) ? 20 : 0) - (/compact|espeak|desktop/i.test(v.name) ? 30 : 0);

// Picks the most natural Hebrew voice for the requested gender.
function pickVoice(gender: Gender): { voice?: SpeechSynthesisVoice; pitch: number; natural: boolean } {
  const he = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("he"));
  if (!he.length) return { pitch: 1, natural: false };
  const isFemale = (v: SpeechSynthesisVoice) => /hila|carmit|female|נשי|אישה|google/i.test(v.name);
  const isMale = (v: SpeechSynthesisVoice) => /asaf|avri|\bmale\b|גבר/i.test(v.name) && !/female/i.test(v.name);
  const best = [...he].sort((a, b) => quality(b) - quality(a));
  const exact = best.find((v) => (gender === "female" ? isFemale(v) && !isMale(v) : isMale(v)));
  const v = exact ?? best[0];
  const natural = quality(v) >= 100;
  if (exact) return { voice: v, pitch: 1, natural };
  // Only one kind of voice on this device: shift its pitch toward the requested gender.
  return { voice: v, pitch: gender === "female" ? (isMale(v) ? 1.25 : 1) : isFemale(v) ? 0.8 : 1, natural };
}

export function AdPlayer({ script }: { script: VideoScript }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const loop = useRef<(now: number) => void>(() => {});
  const recorder = useRef<MediaRecorder | null>(null);
  const imgs = useRef(new Map<string, HTMLImageElement>());
  const clock = useRef({ time: 0, last: 0, scene: -1, speechDone: true, charPos: null as number | null, token: 0, sceneReal: 0 });
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [narrator, setNarrator] = useState<Gender>(script.voice);
  const [hasHebrew, setHasHebrew] = useState(true);
  const [naturalVoice, setNaturalVoice] = useState(true);
  const [speed, setSpeed] = useState(1.25);
  const [recording, setRecording] = useState(false);
  const live = useRef({ voiceOn, narrator, hasHebrew, speed });

  const starts = useMemo(
    () => script.scenes.map((_, i) => script.scenes.slice(0, i).reduce((n, s) => n + s.seconds, 0)),
    [script],
  );
  const total = starts[starts.length - 1] + script.scenes[script.scenes.length - 1].seconds;

  useEffect(() => {
    live.current = { voiceOn, narrator, hasHebrew, speed };
  }, [voiceOn, narrator, hasHebrew, speed]);

  const render = useCallback(() => {
    const c = canvas.current?.getContext("2d");
    if (c) draw(c, script, starts, clock.current.time, clock.current.charPos, imgs.current);
  }, [script, starts]);

  // Speaks one scene exactly as written: short phrases, slightly varied pace, a little faster than default.
  const speak = useCallback(
    (text: string) => {
      const k = clock.current;
      const token = ++k.token;
      k.speechDone = false;
      k.charPos = null;
      window.speechSynthesis.cancel();
      const { voice, pitch, natural } = pickVoice(live.current.narrator);
      const chunks = text.trim() ? [{ 0: text.trim(), index: 0 }] : [];
      if (!chunks.length) {
        k.speechDone = true;
        return;
      }
      setTimeout(() => {
        if (token !== k.token) return;
        chunks.forEach((m, i) => {
          const u = new SpeechSynthesisUtterance(m[0]);
          u.lang = "he-IL";
          if (voice) u.voice = voice;
          u.rate = Math.min(1.7, (natural ? 1 : 0.95) * live.current.speed);
          u.pitch = pitch;
          const offset = m.index ?? 0;
          u.onboundary = (e) => {
            if (token === k.token) k.charPos = offset + e.charIndex;
          };
          const finish = () => {
            if (token === k.token && i === chunks.length - 1) k.speechDone = true;
          };
          u.onend = finish;
          u.onerror = finish;
          window.speechSynthesis.speak(u);
        });
      }, 250);
    },
    [],
  );

  // Sound design: a soft ambient chord under the narration and a short swish at each scene change.
  const audio = useRef<{ ctx: AudioContext; master: GainNode; oscs: OscillatorNode[] } | null>(null);
  const startMusic = useCallback(() => {
    if (audio.current || typeof AudioContext === "undefined") return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
    master.connect(ctx.destination);
    const oscs = [196, 246.94, 293.66, 392].map((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i % 2 ? "triangle" : "sine";
      o.frequency.value = f;
      g.gain.value = 0.012;
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.15 + i * 0.05;
      lg.gain.value = 0.006;
      lfo.connect(lg);
      lg.connect(g.gain);
      lfo.start();
      o.connect(g);
      g.connect(master);
      o.start();
      return o;
    });
    audio.current = { ctx, master, oscs };
  }, []);
  const stopMusic = useCallback(() => {
    const au = audio.current;
    if (!au) return;
    audio.current = null;
    au.master.gain.cancelScheduledValues(au.ctx.currentTime);
    au.master.gain.linearRampToValueAtTime(0, au.ctx.currentTime + 0.4);
    setTimeout(() => void au.ctx.close(), 600);
  }, []);
  const swish = useCallback(() => {
    const au = audio.current;
    if (!au) return;
    const t = au.ctx.currentTime;
    const o = au.ctx.createOscillator();
    const g = au.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(980, t + 0.28);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g);
    g.connect(au.master);
    o.start(t);
    o.stop(t + 0.35);
  }, []);

  const stop = useCallback(() => {
    stopMusic();
    cancelAnimationFrame(raf.current);
    setPlaying(false);
    clock.current.token++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, [stopMusic]);

  const tick = useCallback(
    (now: number) => {
      const k = clock.current;
      k.time += Math.min(0.1, (now - k.last) / 1000) * live.current.speed;
      k.last = now;
      const voiceActive = live.current.voiceOn && live.current.hasHebrew && "speechSynthesis" in window;

      let idx = 0;
      while (idx < starts.length - 1 && k.time >= starts[idx + 1]) idx++;
      if (idx !== k.scene) {
        k.scene = idx;
        k.sceneReal = now;
        if (live.current.voiceOn && k.time > 0.2) swish();
        if (voiceActive) speak(script.scenes[idx].say ?? script.scenes[idx].text.replace(/NearMe\+?/gi, "ניר מי פלוס"));
        else k.speechDone = true;
      }

      // The narration sets the pace: wait for it to finish, and move on right after it does.
      if (voiceActive) {
        const end = starts[idx] + script.scenes[idx].seconds;
        if (!k.speechDone && k.time > end - 0.05) {
          k.time = end - 0.05;
          if (now - k.sceneReal > (script.scenes[idx].seconds + 7) * 1000) k.speechDone = true;
        } else if (k.speechDone && k.time < end - 0.8 && k.time > starts[idx] + script.scenes[idx].seconds * 0.6) {
          k.time = end - 0.8;
        }
      }

      if (k.time >= total) {
        k.time = total;
        render();
        k.scene = -1;
        stop();
        return;
      }
      render();
      raf.current = requestAnimationFrame((t) => loop.current(t));
    },
    [render, script, speak, starts, stop, swish, total],
  );

  useEffect(() => {
    loop.current = tick;
  }, [tick]);

  const play = useCallback(() => {
    const k = clock.current;
    cancelAnimationFrame(raf.current);
    if (k.time >= total) k.time = 0;
    k.scene = -1;
    k.last = performance.now();
    if (live.current.voiceOn) startMusic();
    setPlaying(true);
    raf.current = requestAnimationFrame((t) => loop.current(t));
  }, [startMusic, total]);

  // First frame + cleanup. Fonts are loaded first so the Hebrew text looks right.
  useEffect(() => {
    let alive = true;
    const k = clock.current;
    script.scenes.forEach((s) => {
      for (const src of [...(s.shot ? [s.shot] : []), ...(s.montage ?? [])]) {
        if (imgs.current.has(src)) continue;
        const im = new Image();
        im.onload = () => alive && render();
        im.src = src;
        imgs.current.set(src, im);
      }
    });
    document.fonts?.load("800 40px Heebo").then(() => document.fonts.load("700 46px Heebo")).finally(() => {
      if (alive) {
        k.time = 0;
        render();
      }
    });
    let onVoices: (() => void) | undefined;
    if ("speechSynthesis" in window) {
      onVoices = () => {
        const he = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("he"));
        setHasHebrew(he.length > 0);
        setNaturalVoice(he.some((v) => quality(v) >= 100));
      };
      onVoices();
      window.speechSynthesis.addEventListener("voiceschanged", onVoices);
    }
    return () => {
      alive = false;
      cancelAnimationFrame(raf.current);
      stopMusic();
      k.token++;
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        if (onVoices) window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
      }
    };
  }, [render, script, stopMusic]);

  const download = () => {
    const c = canvas.current;
    if (!c || typeof MediaRecorder === "undefined") return;
    const mimeType = ["video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!mimeType) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(c.captureStream(30), { mimeType, videoBitsPerSecond: 6_000_000 });
    recorder.current = rec;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      setRecording(false);
      setVoiceOn(wasVoice);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      a.download = "nearme-ad.webm";
      a.click();
    };
    const wasVoice = voiceOn;
    live.current = { ...live.current, voiceOn: false };
    setVoiceOn(false);
    setRecording(true);
    clock.current.time = 0;
    rec.start();
    play();
  };

  const seg = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-semibold transition ${active ? "bg-violet-600 text-white shadow" : "text-slate-600 hover:bg-white"}`;

  return (
    <div className="mx-auto w-full max-w-xs">
      <div className="relative overflow-hidden rounded-3xl shadow-2xl shadow-violet-500/30">
        <canvas ref={canvas} width={W} height={H} className="block w-full" role="img" aria-label={`סרטון פרסומת: ${script.scenes.map((s) => s.text).join(" ")}`} />
        {!playing && (
          <button
            onClick={play}
            aria-label="ניגון"
            className="absolute inset-0 grid place-items-center bg-black/20 transition hover:bg-black/10"
          >
            <span className="grid h-20 w-20 place-items-center rounded-full bg-white/95 text-3xl text-violet-700 shadow-xl">▶</span>
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {playing && (
          <button onClick={stop} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">⏸ עצירה</button>
        )}
        <button
          onClick={() => setVoiceOn((v) => !v)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${voiceOn ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-500"}`}
        >
          {voiceOn ? "🔊 קריינות" : "🔇 ללא קול"}
        </button>
        <button onClick={download} disabled={recording} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">
          {recording ? "מקליט..." : "⬇ הורדה"}
        </button>
      </div>
      <div className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-slate-100 p-1 text-center" role="group" aria-label="מהירות">
        <span className="px-2 text-sm text-slate-600">מהירות</span>
        {[1, 1.25, 1.5].map((s) => (
          <button key={s} onClick={() => setSpeed(s)} aria-pressed={speed === s} className={seg(speed === s)}>{s === 1 ? "רגיל" : `${s}x`}</button>
        ))}
      </div>
      {voiceOn && (
        <div className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-slate-100 p-1 text-center">
          <button onClick={() => setNarrator("male")} className={seg(narrator === "male")}>קול גבר</button>
          <button onClick={() => setNarrator("female")} className={seg(narrator === "female")}>קול אישה</button>
        </div>
      )}
      {voiceOn && hasHebrew && !naturalVoice && (
        <p className="mt-2 text-center text-xs text-slate-500">לקול הכי טבעי פתחו את האתר ב-Microsoft Edge (קולות Natural בעברית).</p>
      )}
      {voiceOn && !hasHebrew && (
        <p className="mt-2 text-center text-xs text-slate-500">אין במכשיר הזה קול בעברית, הכתוביות מופיעות על המסך.</p>
      )}
    </div>
  );
}
