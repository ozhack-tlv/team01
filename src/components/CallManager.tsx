"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "idle" | "ring-in" | "ring-out" | "connecting" | "live";
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type Signal = { id: number; kind: "offer" | "answer" | "ice"; payload: string };

const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];

async function api(method: "GET" | "POST", path: string, body?: unknown) {
  const res = await fetch(path, {
    method,
    cache: "no-store",
    headers: { "x-nm-uid": sessionStorage.getItem("nm_uid") ?? "", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
}

// Global video call layer: rings on incoming calls, runs the WebRTC connection and shows the call screen.
export function CallManager() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [peerName, setPeerName] = useState("");
  const [demo, setDemo] = useState(false);
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [wbOpen, setWbOpen] = useState(false);
  const [wantCaps, setWantCaps] = useState(false);
  const [remoteCap, setRemoteCap] = useState("");
  const [color, setColor] = useState("#4f46e5");

  const callId = useRef(0);
  const isCaller = useRef(false);
  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const screen = useRef<MediaStream | null>(null);
  const lastSignal = useRef(0);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const peerStarted = useRef(false);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const connectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const localVideo = useRef<HTMLVideoElement>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const dc = useRef<RTCDataChannel | null>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const recog = useRef<SpeechRecognitionLike | null>(null);
  const notes = useRef("");
  const notesTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const speaking = useRef(false);
  const demoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [asking, setAsking] = useState(false);
  const [youSaid, setYouSaid] = useState("");
  const capTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const cleanup = useCallback((msg = "") => {
    if (pollTimer.current) clearInterval(pollTimer.current);
    if (connectTimer.current) clearTimeout(connectTimer.current);
    pollTimer.current = null;
    stopRecog();
    if (demoTimer.current) clearTimeout(demoTimer.current);
    try {
      speechSynthesis.cancel();
    } catch {
      // not supported
    }
    speaking.current = false;
    setYouSaid("");
    setAsking(false);
    if (capTimer.current) clearTimeout(capTimer.current);
    dc.current?.close();
    dc.current = null;
    pc.current?.close();
    pc.current = null;
    setWbOpen(false);
    setWantCaps(false);
    setRemoteCap("");
    local.current?.getTracks().forEach((t) => t.stop());
    screen.current?.getTracks().forEach((t) => t.stop());
    local.current = null;
    screen.current = null;
    callId.current = 0;
    lastSignal.current = 0;
    pendingIce.current = [];
    peerStarted.current = false;
    setMuted(false);
    setCamOff(false);
    setSharing(false);
    setSeconds(0);
    setDemo(false);
    phaseRef.current = "idle";
    setPhase("idle");
    setNotice(msg);
  }, []);

  async function getMedia(): Promise<boolean> {
    try {
      local.current = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: true });
      return true;
    } catch {
      try {
        local.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        setCamOff(true);
        return true;
      } catch {
        setNotice("אין גישה למצלמה ולמיקרופון. אשרו הרשאה בדפדפן ונסו שוב");
        return false;
      }
    }
  }

  async function sendSignal(kind: string, payload: string) {
    await api("POST", "/api/call", { action: "signal", id: callId.current, kind, payload });
  }

  // Demo call: the provider "speaks" (voice and caption).
  function teacherSays(text: string) {
    setRemoteCap(text);
    if (capTimer.current) clearTimeout(capTimer.current);
    capTimer.current = setTimeout(() => setRemoteCap(""), 9000 + text.length * 40);
    speaking.current = true;
    const stop = () => {
      speaking.current = false;
    };
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "he-IL";
      const he = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("he"));
      if (he) u.voice = he;
      u.rate = 1.05;
      u.onend = stop;
      u.onerror = stop;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch {
      // no speech support: the caption is enough
    }
    setTimeout(stop, 1500 + text.length * 90);
  }

  async function askTeacher(text: string) {
    if (asking || !callId.current) return;
    setAsking(true);
    setYouSaid(text);
    const { ok, data } = await api("POST", "/api/call", { action: "bot", id: callId.current, text });
    await new Promise((done) => setTimeout(done, 700));
    if (ok && data.reply && callId.current) teacherSays(String(data.reply));
    setAsking(false);
  }

  function sendData(msg: object) {
    if (dc.current?.readyState === "open") dc.current.send(JSON.stringify(msg));
  }

  function setupChannel(ch: RTCDataChannel) {
    dc.current = ch;
    ch.onmessage = (e) => {
      let m: { t: string; [k: string]: unknown };
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (m.t === "d") drawSeg(Number(m.x0), Number(m.y0), Number(m.x1), Number(m.y1), String(m.c), Number(m.w));
      else if (m.t === "clr") clearBoard();
      else if (m.t === "wb") setWbOpen(Boolean(m.o));
      else if (m.t === "capreq") (m.on ? startRecog : stopRecog)();
      else if (m.t === "cap") {
        setRemoteCap(String(m.text).slice(0, 200));
        if (capTimer.current) clearTimeout(capTimer.current);
        capTimer.current = setTimeout(() => setRemoteCap(""), 6000);
      }
    };
  }

  function drawSeg(x0: number, y0: number, x1: number, y1: number, col: string, w: number) {
    const cv = board.current;
    if (!cv || ![x0, y0, x1, y1, w].every(Number.isFinite) || !/^#[0-9a-f]{6}$/i.test(col)) return;
    const ctx = cv.getContext("2d")!;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.min(40, Math.max(1, w));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0 * cv.width, y0 * cv.height);
    ctx.lineTo(x1 * cv.width, y1 * cv.height);
    ctx.stroke();
  }

  function clearBoard() {
    const cv = board.current;
    if (cv) cv.getContext("2d")!.clearRect(0, 0, cv.width, cv.height);
  }

  function startRecog() {
    const Ctor = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!Ctor || recog.current) return;
    const r = new Ctor();
    r.lang = "he-IL";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if ((e.results[i] as unknown as { isFinal?: boolean }).isFinal) notes.current += " " + e.results[i][0].transcript;
      }
      if (text.trim()) sendData({ t: "cap", text: text.trim() });
    };
    r.onend = () => {
      if (recog.current === r) {
        try { r.start(); } catch { recog.current = null; }
      }
    };
    recog.current = r;
    if (!notesTimer.current) notesTimer.current = setInterval(flushNotes, 10000);
    try { r.start(); } catch { recog.current = null; }
  }

  function flushNotes() {
    const text = notes.current.trim();
    if (!text || !callId.current) return;
    notes.current = "";
    void api("POST", "/api/call", { action: "notes", id: callId.current, text });
  }

  function stopRecog() {
    flushNotes();
    if (notesTimer.current) clearInterval(notesTimer.current);
    notesTimer.current = null;
    const r = recog.current;
    recog.current = null;
    try { r?.stop(); } catch { /* already stopped */ }
  }

  function toggleCaps() {
    const next = !wantCaps;
    setWantCaps(next);
    if (!next) setRemoteCap("");
    sendData({ t: "capreq", on: next });
  }

  function toggleBoard() {
    const next = !wbOpen;
    setWbOpen(next);
    sendData({ t: "wb", o: next });
  }

  function pointer(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }

  async function startPeer() {
    if (peerStarted.current) return;
    peerStarted.current = true;
    const conn = new RTCPeerConnection({ iceServers: ICE });
    pc.current = conn;
    local.current?.getTracks().forEach((t) => conn.addTrack(t, local.current!));
    conn.ontrack = (e) => {
      if (remoteVideo.current) remoteVideo.current.srcObject = e.streams[0];
    };
    conn.onicecandidate = (e) => {
      if (e.candidate) void sendSignal("ice", JSON.stringify(e.candidate));
    };
    conn.onconnectionstatechange = () => {
      if (conn.connectionState === "connected") {
        if (connectTimer.current) clearTimeout(connectTimer.current);
        setP("live");
      }
      if (conn.connectionState === "failed") {
        void api("POST", "/api/call", { action: "end", id: callId.current });
        cleanup("החיבור נכשל. ייתכן שהרשת חוסמת שיחות וידאו");
      }
    };
    if (isCaller.current) setupChannel(conn.createDataChannel("nm"));
    else conn.ondatachannel = (e) => setupChannel(e.channel);
    setP("connecting");
    connectTimer.current = setTimeout(() => {
      if (phaseRef.current === "connecting") {
        void api("POST", "/api/call", { action: "end", id: callId.current });
        cleanup("החיבור לוקח יותר מדי זמן. נסו שוב, או עברו לרשת אחרת");
      }
    }, 25000);
    if (isCaller.current) {
      const offer = await conn.createOffer();
      await conn.setLocalDescription(offer);
      await sendSignal("offer", JSON.stringify(offer));
    }
  }

  async function handleSignal(s: Signal) {
    const conn = pc.current;
    if (!conn) return;
    if (s.kind === "offer" && !isCaller.current) {
      await conn.setRemoteDescription(JSON.parse(s.payload));
      for (const c of pendingIce.current.splice(0)) await conn.addIceCandidate(c).catch(() => {});
      const answer = await conn.createAnswer();
      await conn.setLocalDescription(answer);
      await sendSignal("answer", JSON.stringify(answer));
    } else if (s.kind === "answer" && isCaller.current) {
      await conn.setRemoteDescription(JSON.parse(s.payload));
      for (const c of pendingIce.current.splice(0)) await conn.addIceCandidate(c).catch(() => {});
    } else if (s.kind === "ice") {
      const cand = JSON.parse(s.payload);
      if (conn.remoteDescription) await conn.addIceCandidate(cand).catch(() => {});
      else pendingIce.current.push(cand);
    }
  }

  function beginPolling() {
    if (pollTimer.current) clearInterval(pollTimer.current);
    pollTimer.current = setInterval(async () => {
      if (!callId.current) return;
      const { ok, data } = await api("GET", `/api/call?id=${callId.current}&after=${lastSignal.current}`);
      if (!ok) return;
      if (["ended", "declined", "missed"].includes(data.status)) {
        cleanup(data.status === "declined" ? "השיחה נדחתה" : data.status === "missed" ? "אין מענה" : "השיחה הסתיימה");
        return;
      }
      if (data.status === "active" && !peerStarted.current) await startPeer();
      for (const s of data.signals as Signal[]) {
        lastSignal.current = Math.max(lastSignal.current, s.id);
        await handleSignal(s);
      }
    }, 1000);
  }

  // Start a call (from the chat button).
  useEffect(() => {
    const onStart = async (e: Event) => {
      if (phaseRef.current !== "idle") return;
      const { to } = (e as CustomEvent<{ to: number }>).detail;
      setNotice("");
      const { ok, data } = await api("POST", "/api/call", { action: "start", to });
      if (!ok) {
        setNotice(data.error ?? "אי אפשר להתחיל שיחה");
        return;
      }
      callId.current = data.id;
      isCaller.current = true;
      setPeerName(data.name);
      const gotMedia = await getMedia();
      if (data.demo) {
        // Simulated provider: it rings for a moment, picks up and greets.
        setDemo(true);
        setNotice("");
        setP("ring-out");
        demoTimer.current = setTimeout(() => {
          if (!callId.current) return;
          setP("live");
          demoTimer.current = setTimeout(() => callId.current && teacherSays(String(data.greeting)), 900);
        }, 2800);
        return;
      }
      if (!gotMedia) {
        await api("POST", "/api/call", { action: "end", id: data.id });
        callId.current = 0;
        return;
      }
      setP("ring-out");
      beginPolling();
    };
    window.addEventListener("nm-start-call", onStart);
    return () => window.removeEventListener("nm-start-call", onStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Look for incoming calls while idle.
  useEffect(() => {
    let stopped = false;
    let pause = 0;
    const t = setInterval(async () => {
      if (stopped || phaseRef.current !== "idle" || Date.now() < pause) return;
      const { ok, status, data } = await api("GET", "/api/call?mode=incoming");
      if (status === 401) pause = Date.now() + 30000;
      if (ok && data.call && phaseRef.current === "idle") {
        callId.current = data.call.id;
        isCaller.current = false;
        setPeerName(data.call.name);
        setNotice("");
        setP("ring-in");
        beginPolling();
      }
    }, 3000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ring tone while ringing.
  useEffect(() => {
    if (phase !== "ring-in" && phase !== "ring-out") return;
    let timer: ReturnType<typeof setInterval>;
    try {
      const ctx = (audioCtx.current ??= new AudioContext());
      const beep = () => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = phase === "ring-in" ? 880 : 440;
        g.gain.value = 0.05;
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.35);
      };
      beep();
      timer = setInterval(beep, 1600);
      return () => clearInterval(timer);
    } catch {
      return;
    }
  }, [phase]);

  // Attach streams to the video elements when the call screen appears.
  useEffect(() => {
    if (localVideo.current && local.current) localVideo.current.srcObject = local.current;
  }, [phase, camOff]);

  // Call timer.
  useEffect(() => {
    if (phase !== "live") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Hang up if the tab closes.
  useEffect(() => {
    const onHide = () => {
      if (callId.current) fetch("/api/call", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "x-nm-uid": sessionStorage.getItem("nm_uid") ?? "" }, body: JSON.stringify({ action: "end", id: callId.current }) });
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  async function accept() {
    if (!(await getMedia())) {
      await api("POST", "/api/call", { action: "decline", id: callId.current });
      cleanup(notice);
      return;
    }
    await api("POST", "/api/call", { action: "accept", id: callId.current });
    setP("connecting");
  }

  async function decline() {
    await api("POST", "/api/call", { action: "decline", id: callId.current });
    cleanup();
  }

  async function hangUp() {
    flushNotes();
    await api("POST", "/api/call", { action: "end", id: callId.current });
    cleanup();
  }

  function toggleMute() {
    const next = !muted;
    local.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  }

  function toggleCam() {
    const next = !camOff;
    local.current?.getVideoTracks().forEach((t) => (t.enabled = !next));
    setCamOff(next);
  }

  async function toggleShare() {
    const sender = pc.current?.getSenders().find((s) => s.track?.kind === "video");
    if (sharing) {
      const cam = local.current?.getVideoTracks()[0];
      if (sender && cam) await sender.replaceTrack(cam);
      screen.current?.getTracks().forEach((t) => t.stop());
      screen.current = null;
      setSharing(false);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screen.current = s;
      const track = s.getVideoTracks()[0];
      if (sender) await sender.replaceTrack(track);
      track.onended = () => void toggleShare();
      setSharing(true);
    } catch {
      // user cancelled
    }
  }

  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const btn = "grid h-14 w-14 place-items-center rounded-full text-2xl shadow-lg transition hover:scale-105";

  if (phase === "idle") {
    return notice ? (
      <div role="alert" className="fixed inset-x-4 bottom-4 z-[70] mx-auto max-w-md rounded-2xl bg-slate-900 px-5 py-3 text-center text-white shadow-2xl">
        {notice}
        <button onClick={() => setNotice("")} aria-label="סגירה" className="ms-3 font-bold">✕</button>
      </div>
    ) : null;
  }

  if (phase === "ring-in") {
    return (
      <div role="alertdialog" aria-label="שיחת וידאו נכנסת" className="fixed inset-x-4 top-4 z-[70] mx-auto max-w-md animate-fade-up rounded-3xl bg-slate-900 p-5 text-white shadow-2xl">
        <p className="text-sm text-slate-300">📹 שיחת וידאו נכנסת</p>
        <p className="mt-1 text-2xl font-extrabold">{peerName}</p>
        <div className="mt-4 flex gap-3">
          <button onClick={accept} className="flex-1 rounded-2xl bg-emerald-500 py-3 text-lg font-bold hover:bg-emerald-600">מענה</button>
          <button onClick={decline} className="flex-1 rounded-2xl bg-rose-600 py-3 text-lg font-bold hover:bg-rose-700">דחייה</button>
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="שיחת וידאו" className="fixed inset-0 z-[70] flex flex-col bg-slate-950 text-white">
      <div className="relative flex-1 overflow-hidden">
        {demo ? (
          <DemoRemote name={peerName} speaking={speaking} />
        ) : (
          <video ref={remoteVideo} autoPlay playsInline className="h-full w-full object-cover" />
        )}
        {(phase === "ring-out" || phase === "connecting") && (
          <div className="absolute inset-0 grid place-items-center bg-slate-950/80 text-center">
            <div>
              <div className="mx-auto h-20 w-20 animate-pulse rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500" />
              <p className="mt-5 text-2xl font-extrabold">{phase === "ring-out" ? `מתקשרים אל ${peerName}...` : "מתחברים..."}</p>
              <p className="mt-1 text-slate-300">{phase === "ring-out" ? "ממתינים למענה" : "מקימים חיבור מאובטח"}</p>
            </div>
          </div>
        )}
        <div className="absolute start-4 top-4 rounded-full bg-black/50 px-4 py-1.5 text-sm font-semibold">
          {peerName} {phase === "live" && `· ${time}`}
        </div>
        {demo && <div className="absolute end-4 top-4 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900">הדגמה: נותן שירות לדוגמה</div>}
        <div className={`absolute inset-0 flex-col bg-white/95 ${wbOpen ? "flex" : "hidden"}`}>
          <canvas
            ref={board}
            width={1000}
            height={700}
            aria-label="לוח לבן משותף"
            className="min-h-0 w-full flex-1 cursor-crosshair touch-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drawing.current = pointer(e);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const p = pointer(e);
              const a = drawing.current;
              drawSeg(a.x, a.y, p.x, p.y, color, 4);
              sendData({ t: "d", x0: a.x, y0: a.y, x1: p.x, y1: p.y, c: color, w: 4 });
              drawing.current = p;
            }}
            onPointerUp={() => (drawing.current = null)}
            onPointerCancel={() => (drawing.current = null)}
          />
          <div className="flex items-center justify-center gap-3 bg-slate-100 p-2 text-slate-900">
            {["#4f46e5", "#e11d48", "#059669", "#111827"].map((col) => (
              <button key={col} onClick={() => setColor(col)} aria-label={`צבע ${col}`} aria-pressed={color === col} style={{ background: col }} className={`h-8 w-8 rounded-full ${color === col ? "ring-4 ring-slate-400" : ""}`} />
            ))}
            <button onClick={() => { clearBoard(); sendData({ t: "clr" }); }} className="rounded-xl bg-white px-4 py-1.5 font-semibold shadow">🧽 ניקוי</button>
          </div>
        </div>
        {remoteCap && (
          <div role="status" aria-live="polite" className="absolute inset-x-4 bottom-4 mx-auto max-w-2xl rounded-2xl bg-black/75 px-5 py-3 text-center text-xl font-semibold">
            {remoteCap}
          </div>
        )}
        <video
          ref={localVideo}
          autoPlay
          playsInline
          muted
          className={`absolute bottom-4 end-4 h-40 w-28 rounded-2xl border-2 border-white/40 bg-slate-800 object-cover shadow-xl sm:h-48 sm:w-36 ${camOff ? "opacity-30" : ""}`}
        />
      </div>
      {demo && phase === "live" && (
        <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 px-4 pt-3">
          {youSaid && <span className="w-full text-center text-sm text-slate-400">שאלתם: {youSaid}</span>}
          {["מה המחיר לשיעור?", "מתי אתה פנוי?", "אפשר שיעור ניסיון?", "איפה השיעורים מתקיימים?"].map((q) => (
            <button key={q} disabled={asking} onClick={() => askTeacher(q)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20 disabled:opacity-50">
              {q}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-center gap-4 bg-slate-900 px-4 py-4">
        <button onClick={toggleMute} aria-pressed={muted} aria-label={muted ? "הפעלת מיקרופון" : "השתקה"} className={`${btn} ${muted ? "bg-rose-600" : "bg-slate-700"}`}>{muted ? "🔇" : "🎤"}</button>
        <button onClick={toggleCam} aria-pressed={camOff} aria-label={camOff ? "הפעלת מצלמה" : "כיבוי מצלמה"} className={`${btn} ${camOff ? "bg-rose-600" : "bg-slate-700"}`}>{camOff ? "🚫" : "📷"}</button>
        <button onClick={toggleBoard} aria-pressed={wbOpen} aria-label="לוח לבן" className={`${btn} ${wbOpen ? "bg-emerald-600" : "bg-slate-700"}`}>🎨</button>
        {!demo && <button onClick={toggleCaps} aria-pressed={wantCaps} aria-label="כתוביות חיות" className={`${btn} ${wantCaps ? "bg-emerald-600" : "bg-slate-700"}`}>💬</button>}
        {!demo && <button onClick={toggleShare} aria-pressed={sharing} aria-label="שיתוף מסך" className={`${btn} ${sharing ? "bg-emerald-600" : "bg-slate-700"}`}>🖥️</button>}
        <button onClick={hangUp} aria-label="סיום שיחה" className={`${btn} bg-rose-600`}>📞</button>
      </div>
    </div>
  );
}

// Simulated remote side for demo providers (animated avatar with a voice waveform).
function DemoRemote({ name, speaking }: { name: string; speaking: React.RefObject<boolean> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    const draw = (t: number) => {
      const w = (c.width = c.clientWidth);
      const h = (c.height = c.clientHeight);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#312e81");
      g.addColorStop(1, "#86198f");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2 - 20;
      const s = t / 1000;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, 90 + ((s * 40 + i * 30) % 90), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${0.25 - ((s * 40 + i * 30) % 90) / 400})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 80, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.fillStyle = "#4c1d95";
      ctx.font = "bold 60px Heebo, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(name.split(" ").map((p) => p[0]).join("").slice(0, 2), cx, cy + 4);
      for (let i = 0; i < 21; i++) {
        const bar = 6 + Math.abs(Math.sin(s * 5 + i * 0.7) * Math.sin(s * 1.3 + i)) * (speaking.current ? 52 : 6);
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillRect(cx - 105 + i * 10, cy + 130 - bar / 2, 6, bar);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [name, speaking]);
  return <canvas ref={ref} aria-label={`שיחה מדומה עם ${name}`} className="h-full w-full" />;
}
