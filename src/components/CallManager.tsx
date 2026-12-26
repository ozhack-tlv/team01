"use client";

import { useEffect, useRef, useState } from "react";

type Phase = "idle" | "ring-in" | "prejoin" | "ring-out" | "connecting" | "live";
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
type ChatMsg = { mine: boolean; text: string };
type Floating = { id: number; emoji: string; left: number };

const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
const REACTIONS = ["👍", "👏", "❤️", "😂", "😮", "🎉"];

async function api(method: "GET" | "POST", path: string, body?: unknown) {
  const res = await fetch(path, {
    method,
    cache: "no-store",
    headers: { "x-nm-uid": sessionStorage.getItem("nm_uid") ?? "", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2);

// Global video call layer: rings on incoming calls, runs the WebRTC connection and shows the call screen.
export function CallManager() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [peerName, setPeerName] = useState("");
  const [demo, setDemo] = useState(false);
  const [demoBiz, setDemoBiz] = useState(false);
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [hasMedia, setHasMedia] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [wbOpen, setWbOpen] = useState(false);
  const [wantCaps, setWantCaps] = useState(false);
  const [remoteCap, setRemoteCap] = useState("");
  const [color, setColor] = useState("#4f46e5");
  const [asking, setAsking] = useState(false);
  const [youSaid, setYouSaid] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [unread, setUnread] = useState(0);
  const [reactOpen, setReactOpen] = useState(false);
  const [floating, setFloating] = useState<Floating[]>([]);
  const [handUp, setHandUp] = useState(false);
  const [remote, setRemote] = useState({ mic: true, cam: true, hand: false, sharing: false });
  const [localTalking, setLocalTalking] = useState(false);
  const [remoteTalking, setRemoteTalking] = useState(false);
  const [unstable, setUnstable] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [capAsk, setCapAsk] = useState(false); // the other side asked for captions of my speech
  const [captioned, setCaptioned] = useState(false); // my speech is being turned into text now
  const [draft, setDraft] = useState("");
  const [joinMode, setJoinMode] = useState<"start" | "accept">("start");

  const callId = useRef(0);
  const isCaller = useRef(false);
  const pre = useRef<{ mode: "start" | "accept"; to: number } | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const remoteStream = useRef<MediaStream | null>(null);
  const screen = useRef<MediaStream | null>(null);
  const lastSignal = useRef(0);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const peerStarted = useRef(false);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const connectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteWatch = useRef<(() => void) | null>(null);
  const [canToggleCam, setCanToggleCam] = useState(false);
  const phaseRef = useRef<Phase>("idle");
  const audioCtx = useRef<AudioContext | null>(null);
  const dc = useRef<RTCDataChannel | null>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const recog = useRef<SpeechRecognitionLike | null>(null);
  const notes = useRef("");
  const notesTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const speaking = useRef(false);
  const demoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const capTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floatId = useRef(0);
  const chatOpenRef = useRef(false);
  const stateRef = useRef({ muted: false, camOff: false, sharing: false });
  const actions = useRef({ toggleMute: () => {}, toggleCam: () => {} });
  const greeting = useRef("");

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  function cleanup(msg = "") {
    if (pollTimer.current) clearInterval(pollTimer.current);
    if (connectTimer.current) clearTimeout(connectTimer.current);
    remoteWatch.current?.();
    remoteWatch.current = null;
    pollTimer.current = null;
    stopCaptioning();
    setCapAsk(false);
    if (demoTimer.current) clearTimeout(demoTimer.current);
    try {
      speechSynthesis.cancel();
    } catch {
      // not supported
    }
    speaking.current = false;
    if (capTimer.current) clearTimeout(capTimer.current);
    dc.current?.close();
    dc.current = null;
    pc.current?.close();
    pc.current = null;
    local.current?.getTracks().forEach((t) => t.stop());
    screen.current?.getTracks().forEach((t) => t.stop());
    local.current = null;
    screen.current = null;
    remoteStream.current = null;
    pre.current = null;
    callId.current = 0;
    lastSignal.current = 0;
    pendingIce.current = [];
    peerStarted.current = false;
    stateRef.current = { muted: false, camOff: false, sharing: false };
    chatOpenRef.current = false;
    setYouSaid("");
    setAsking(false);
    setWbOpen(false);
    setWantCaps(false);
    setRemoteCap("");
    setMuted(false);
    setCamOff(false);
    setHasMedia(true);
    setCanToggleCam(false);
    setSharing(false);
    setSeconds(0);
    setDemo(false);
    setChat([]);
    setChatOpen(false);
    setUnread(0);
    setReactOpen(false);
    setFloating([]);
    setHandUp(false);
    setRemote({ mic: true, cam: true, hand: false, sharing: false });
    setLocalTalking(false);
    setRemoteTalking(false);
    setUnstable(false);
    setDraft("");
    phaseRef.current = "idle";
    setPhase("idle");
    setNotice(msg);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  async function getMedia(): Promise<boolean> {
    try {
      local.current = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: true });
      setHasMedia(true);
      setCanToggleCam(true);
      return true;
    } catch {
      try {
        local.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        stateRef.current.camOff = true;
        setCamOff(true);
        setHasMedia(true);
        return true;
      } catch {
        stateRef.current.camOff = true;
        setCamOff(true);
        setHasMedia(false);
        return false;
      }
    }
  }

  async function sendSignal(kind: string, payload: string) {
    await api("POST", "/api/call", { action: "signal", id: callId.current, kind, payload });
  }

  function sendData(msg: object) {
    if (dc.current?.readyState === "open") dc.current.send(JSON.stringify(msg));
  }

  function sendState() {
    sendData({ t: "st", mic: !stateRef.current.muted, cam: !stateRef.current.camOff, sharing: stateRef.current.sharing });
  }

  // Detects who is talking (audio level) for the green ring around a video.
  function watchLevel(stream: MediaStream, set: (talking: boolean) => void): () => void {
    try {
      const ctx = (audioCtx.current ??= new AudioContext());
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      const t = setInterval(() => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += (v - 128) * (v - 128);
        set(Math.sqrt(sum / buf.length) > 6);
      }, 200);
      return () => {
        clearInterval(t);
        src.disconnect();
      };
    } catch {
      return () => {};
    }
  }

  // Demo call: the provider "speaks" (voice, caption and chat).
  function teacherSays(text: string) {
    setRemoteCap(text);
    setChat((c) => [...c, { mine: false, text }]);
    if (!chatOpenRef.current) setUnread((n) => n + 1);
    if (capTimer.current) clearTimeout(capTimer.current);
    capTimer.current = setTimeout(() => setRemoteCap(""), 9000 + text.length * 40);
    speaking.current = true;
    setRemoteTalking(true);
    const stop = () => {
      speaking.current = false;
      setRemoteTalking(false);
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
    setChat((c) => [...c, { mine: true, text }]);
    const { ok, data } = await api("POST", "/api/call", { action: "bot", id: callId.current, text });
    await new Promise((done) => setTimeout(done, 700));
    if (ok && data.reply && callId.current) teacherSays(String(data.reply));
    setAsking(false);
  }

  function floatEmoji(emoji: string) {
    const id = ++floatId.current;
    setFloating((f) => [...f, { id, emoji, left: 10 + Math.random() * 80 }]);
    setTimeout(() => setFloating((f) => f.filter((x) => x.id !== id)), 3200);
  }

  function sendReaction(emoji: string) {
    floatEmoji(emoji);
    sendData({ t: "re", e: emoji });
    setReactOpen(false);
  }

  function toggleHand() {
    const next = !handUp;
    setHandUp(next);
    sendData({ t: "hand", on: next });
  }

  function submitChat() {
    const text = draft.trim().slice(0, 500);
    if (!text) return;
    setDraft("");
    if (demo) {
      void askTeacher(text);
      return;
    }
    setChat((c) => [...c, { mine: true, text }]);
    sendData({ t: "chat", text });
  }

  function setupChannel(ch: RTCDataChannel) {
    dc.current = ch;
    ch.onopen = () => sendState();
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
      else if (m.t === "capreq") {
        // The other side wants captions of what we say: nothing starts before we agree.
        if (m.on) setCapAsk(true);
        else {
          setCapAsk(false);
          stopCaptioning();
        }
      } else if (m.t === "capno") {
        setWantCaps(false);
        setRemoteCap("הצד השני בחר בלי כתוביות");
        if (capTimer.current) clearTimeout(capTimer.current);
        capTimer.current = setTimeout(() => setRemoteCap(""), 4000);
      }
      else if (m.t === "cap") {
        setRemoteCap(String(m.text).slice(0, 200));
        if (capTimer.current) clearTimeout(capTimer.current);
        capTimer.current = setTimeout(() => setRemoteCap(""), 6000);
      } else if (m.t === "st") setRemote((r) => ({ ...r, mic: Boolean(m.mic), cam: Boolean(m.cam), sharing: Boolean(m.sharing) }));
      else if (m.t === "hand") setRemote((r) => ({ ...r, hand: Boolean(m.on) }));
      else if (m.t === "re") floatEmoji(String(m.e).slice(0, 4));
      else if (m.t === "chat") {
        setChat((c) => [...c, { mine: false, text: String(m.text).slice(0, 500) }]);
        if (!chatOpenRef.current) setUnread((n) => n + 1);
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
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor || recog.current) return;
    const r = new Ctor();
    r.lang = "he-IL";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      if (stateRef.current.muted) return; // muted means nothing is written down either
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if ((e.results[i] as unknown as { isFinal?: boolean }).isFinal) notes.current += " " + e.results[i][0].transcript;
      }
      if (text.trim()) sendData({ t: "cap", text: text.trim() });
    };
    r.onend = () => {
      if (recog.current === r) {
        try {
          r.start();
        } catch {
          recog.current = null;
        }
      }
    };
    recog.current = r;
    if (!notesTimer.current) notesTimer.current = setInterval(flushNotes, 10000);
    try {
      r.start();
    } catch {
      recog.current = null;
    }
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
    try {
      r?.stop();
    } catch {
      // already stopped
    }
  }

  function answerCaptions(ok: boolean) {
    setCapAsk(false);
    if (ok) {
      startRecog();
      setCaptioned(Boolean(recog.current));
    }
    if (!ok || !recog.current) sendData({ t: "capno" });
  }

  function stopCaptioning() {
    stopRecog();
    setCaptioned(false);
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

  function boardPoint(e: React.PointerEvent<HTMLCanvasElement>) {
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
      remoteStream.current = e.streams[0];
      const el = document.getElementById("nm-remote-video") as HTMLVideoElement | null;
      if (el) el.srcObject = e.streams[0];
      remoteWatch.current?.();
      remoteWatch.current = watchLevel(e.streams[0], setRemoteTalking);
    };
    conn.onicecandidate = (e) => {
      if (e.candidate) void sendSignal("ice", JSON.stringify(e.candidate));
    };
    conn.onconnectionstatechange = () => {
      if (conn.connectionState === "connected") {
        if (connectTimer.current) clearTimeout(connectTimer.current);
        setUnstable(false);
        setP("live");
      }
      if (conn.connectionState === "disconnected") setUnstable(true);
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
      const offer = await conn.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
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
      if (data.status === "active" && !peerStarted.current && phaseRef.current !== "prejoin") await startPeer();
      for (const s of data.signals as Signal[]) {
        lastSignal.current = Math.max(lastSignal.current, s.id);
        await handleSignal(s);
      }
    }, 1000);
  }

  // Step 1 of every call: a preparation screen with a camera preview (like Zoom).
  async function openPrejoin(mode: "start" | "accept", to: number) {
    pre.current = { mode, to };
    setJoinMode(mode);
    await getMedia();
    setP("prejoin");
  }

  // Step 2: the user pressed "join" / "start".
  async function confirmJoin() {
    const p = pre.current;
    if (!p) return;
    local.current?.getAudioTracks().forEach((t) => (t.enabled = !stateRef.current.muted));
    local.current?.getVideoTracks().forEach((t) => (t.enabled = !stateRef.current.camOff));
    if (p.mode === "accept") {
      await api("POST", "/api/call", { action: "accept", id: callId.current });
      setP("connecting");
      return;
    }
    const { ok, data } = await api("POST", "/api/call", { action: "start", to: p.to });
    if (!ok) {
      cleanup(data.error ?? "אי אפשר להתחיל שיחה");
      return;
    }
    callId.current = data.id;
    isCaller.current = true;
    setPeerName(data.name);
    if (data.demo) {
      // Simulated provider: it rings for a moment, picks up and greets.
      greeting.current = String(data.greeting);
      setDemo(true);
      setDemoBiz(Boolean(data.biz));
      setP("ring-out");
      demoTimer.current = setTimeout(() => {
        if (!callId.current) return;
        setP("live");
        demoTimer.current = setTimeout(() => callId.current && teacherSays(greeting.current), 900);
      }, 2800);
      return;
    }
    setP("ring-out");
    beginPolling();
  }

  async function cancelPrejoin() {
    if (pre.current?.mode === "accept") await api("POST", "/api/call", { action: "decline", id: callId.current });
    cleanup();
  }

  // Start a call (from the chat button).
  useEffect(() => {
    const onStart = (e: Event) => {
      if (phaseRef.current !== "idle") return;
      setNotice("");
      void openPrejoin("start", (e as CustomEvent<{ to: number }>).detail.to);
    };
    window.addEventListener("nm-start-call", onStart);
    return () => window.removeEventListener("nm-start-call", onStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Look for incoming calls while idle.
  useEffect(() => {
    let stopped = false;
    let pause = 0;
    let busy = false; // a slow request must not pile up more requests behind it
    const t = setInterval(async () => {
      if (stopped || busy || phaseRef.current !== "idle" || Date.now() < pause) return;
      busy = true;
      const { ok, status, data } = await api("GET", "/api/call?mode=incoming").finally(() => {
        busy = false;
      });
      if (status === 401) pause = Date.now() + 30000;
      if (ok && data.call && phaseRef.current === "idle") {
        callId.current = data.call.id;
        isCaller.current = false;
        setPeerName(data.call.name);
        setNotice("");
        setP("ring-in");
        beginPolling();
      }
    }, 4000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ring tone while ringing.
  useEffect(() => {
    if (phase !== "ring-in" && phase !== "ring-out") return;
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
      const timer = setInterval(beep, 1600);
      return () => clearInterval(timer);
    } catch {
      return;
    }
  }, [phase]);

  // Local speaking detector.
  useEffect(() => {
    if ((phase !== "live" && phase !== "prejoin") || !local.current || local.current.getAudioTracks().length === 0) return;
    return watchLevel(local.current, (talking) => setLocalTalking(talking && !stateRef.current.muted));
  }, [phase]);

  // Call timer.
  useEffect(() => {
    if (phase !== "live") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Hang up if the tab closes.
  useEffect(() => {
    const onHide = () => {
      if (callId.current)
        fetch("/api/call", {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "application/json", "x-nm-uid": sessionStorage.getItem("nm_uid") ?? "" },
          body: JSON.stringify({ action: "end", id: callId.current }),
        });
    };
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("pagehide", onHide);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  // Keyboard shortcuts: M = microphone, V = camera.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "live" && phaseRef.current !== "prejoin") return;
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "m" || e.key === "M" || e.key === "צ") actions.current.toggleMute();
      if (e.key === "v" || e.key === "V" || e.key === "ה") actions.current.toggleCam();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
    const next = !stateRef.current.muted;
    stateRef.current.muted = next;
    local.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
    sendState();
  }

  function toggleCam() {
    if (!local.current || local.current.getVideoTracks().length === 0) return;
    const next = !stateRef.current.camOff;
    stateRef.current.camOff = next;
    local.current.getVideoTracks().forEach((t) => (t.enabled = !next));
    setCamOff(next);
    sendState();
  }

  useEffect(() => {
    actions.current = { toggleMute, toggleCam };
  });

  async function toggleShare() {
    const sender = pc.current?.getSenders().find((s) => s.track?.kind === "video");
    if (sharing) {
      const cam = local.current?.getVideoTracks()[0];
      if (sender && cam) await sender.replaceTrack(cam);
      screen.current?.getTracks().forEach((t) => t.stop());
      screen.current = null;
      stateRef.current.sharing = false;
      setSharing(false);
      sendState();
      return;
    }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screen.current = s;
      const track = s.getVideoTracks()[0];
      if (sender) await sender.replaceTrack(track);
      track.onended = () => void toggleShare();
      stateRef.current.sharing = true;
      setSharing(true);
      sendState();
    } catch {
      // user cancelled
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void overlay.current?.requestFullscreen?.().catch(() => {});
  }

  function toggleChat() {
    const next = !chatOpen;
    setChatOpen(next);
    chatOpenRef.current = next;
    if (next) setUnread(0);
  }

  const attachLocal = (el: HTMLVideoElement | null) => {
    if (el && local.current && el.srcObject !== local.current) el.srcObject = local.current;
  };
  const attachRemote = (el: HTMLVideoElement | null) => {
    if (el && remoteStream.current && el.srcObject !== remoteStream.current) el.srcObject = remoteStream.current;
  };

  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const ctrl = "flex min-w-16 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-xs font-semibold transition hover:bg-white/10";
  const ctrlIcon = "grid h-12 w-12 place-items-center rounded-full text-2xl";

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
          <button onClick={() => void openPrejoin("accept", 0)} className="flex-1 rounded-2xl bg-emerald-500 py-3 text-lg font-bold hover:bg-emerald-600">מענה</button>
          <button onClick={decline} className="flex-1 rounded-2xl bg-rose-600 py-3 text-lg font-bold hover:bg-rose-700">דחייה</button>
        </div>
      </div>
    );
  }

  if (phase === "prejoin") {
    const accept = joinMode === "accept";
    return (
      <div role="dialog" aria-modal="true" aria-label="הכנה לשיחה" className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-slate-950/95 p-4 text-white">
        <div className="w-full max-w-lg rounded-3xl bg-slate-900 p-6 shadow-2xl">
          <h2 className="text-2xl font-extrabold">{accept ? `שיחה מ${peerName}` : "מוכנים לשיחה?"}</h2>
          <p className="mt-1 text-slate-300">בדקו איך אתם נראים ונשמעים לפני שמצטרפים.</p>
          <div className={`relative mt-4 aspect-video overflow-hidden rounded-2xl bg-slate-800 ring-4 ${localTalking ? "ring-emerald-400" : "ring-transparent"}`}>
            {hasMedia && !camOff ? (
              <video ref={attachLocal} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-center text-slate-300">
                <div>
                  <div className="text-5xl">{hasMedia ? "📷" : "🚫"}</div>
                  <p className="mt-2">{hasMedia ? "המצלמה כבויה" : "אין גישה למצלמה ולמיקרופון"}</p>
                  {!hasMedia && <p className="px-6 text-sm">אשרו הרשאה בדפדפן (סמל המנעול ליד הכתובת) ורעננו, או הצטרפו בלי וידאו וקול.</p>}
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 flex justify-center gap-3">
            <button onClick={toggleMute} disabled={!hasMedia} aria-pressed={muted} className={`${ctrl} ${muted ? "text-rose-300" : ""}`}>
              <span className={`${ctrlIcon} ${muted ? "bg-rose-600" : "bg-slate-700"}`}>{muted ? "🔇" : "🎤"}</span>
              {muted ? "מושתק" : "מיקרופון"}
            </button>
            <button onClick={toggleCam} disabled={!canToggleCam} aria-pressed={camOff} className={`${ctrl} ${camOff ? "text-rose-300" : ""}`}>
              <span className={`${ctrlIcon} ${camOff ? "bg-rose-600" : "bg-slate-700"}`}>{camOff ? "🚫" : "📷"}</span>
              {camOff ? "מצלמה כבויה" : "מצלמה"}
            </button>
          </div>
          <div className="mt-5 flex gap-3">
            <button onClick={() => void confirmJoin()} className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-lg font-bold hover:opacity-90">
              {accept ? "הצטרפות לשיחה" : "התחלת שיחה"}
            </button>
            <button onClick={() => void cancelPrejoin()} className="rounded-2xl bg-white/10 px-5 py-3 font-semibold hover:bg-white/20">ביטול</button>
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">🔒 השיחה מוצפנת ועוברת ישירות בין המכשירים</p>
        </div>
      </div>
    );
  }

  const waiting = phase === "ring-out" || phase === "connecting";
  const showAvatar = !demo && phase === "live" && !remote.cam;

  return (
    <div ref={overlay} role="dialog" aria-modal="true" aria-label="שיחת וידאו" className="fixed inset-0 z-[70] flex flex-col bg-slate-950 text-white">
      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className={`absolute inset-2 overflow-hidden rounded-3xl bg-slate-900 ring-4 transition ${remoteTalking && phase === "live" ? "ring-emerald-400" : "ring-transparent"}`}>
            {demo ? (
              <DemoRemote name={peerName} speaking={speaking} />
            ) : (
              <video id="nm-remote-video" ref={attachRemote} autoPlay playsInline className={`h-full w-full ${remote.sharing ? "object-contain" : "object-cover"}`} />
            )}
            {showAvatar && (
              <div className="absolute inset-0 grid place-items-center bg-slate-800">
                <div className="text-center">
                  <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-4xl font-extrabold">{initials(peerName)}</div>
                  <p className="mt-3 text-lg font-semibold">{peerName}</p>
                  <p className="text-sm text-slate-300">המצלמה כבויה</p>
                </div>
              </div>
            )}
            {waiting && (
              <div className="absolute inset-0 grid place-items-center bg-slate-950/80 text-center">
                <div>
                  <div className="mx-auto h-20 w-20 animate-pulse rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500" />
                  <p className="mt-5 text-2xl font-extrabold">{phase === "ring-out" ? `מתקשרים אל ${peerName}...` : "מתחברים..."}</p>
                  <p className="mt-1 text-slate-300">{phase === "ring-out" ? "ממתינים למענה" : "מקימים חיבור מאובטח"}</p>
                </div>
              </div>
            )}
            {unstable && <div role="status" className="absolute inset-x-0 top-14 mx-auto w-fit rounded-full bg-amber-400 px-4 py-1.5 text-sm font-bold text-slate-900">החיבור לא יציב, מנסים להתחבר מחדש...</div>}
          </div>

          <div className="absolute start-6 top-6 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-black/55 px-4 py-1.5 text-sm font-semibold">
              {peerName} {phase === "live" && `· ${time}`}
            </span>
            <span className="rounded-full bg-black/55 px-3 py-1.5 text-xs">🔒 מוצפן</span>
            {!demo && !remote.mic && phase === "live" && <span className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold">🔇 מושתק/ת</span>}
            {remote.hand && <span className="animate-bounce rounded-full bg-amber-400 px-3 py-1.5 text-sm font-bold text-slate-900">✋ מבקש/ת לדבר</span>}
          </div>
          {demo && <div className="absolute end-6 top-6 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900">הדגמה: נותן שירות לדוגמה</div>}

          <div className={`absolute inset-2 flex-col rounded-3xl bg-white/95 ${wbOpen ? "flex" : "hidden"}`}>
            <canvas
              ref={board}
              width={1000}
              height={700}
              aria-label="לוח לבן משותף"
              className="min-h-0 w-full flex-1 cursor-crosshair touch-none"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drawing.current = boardPoint(e);
              }}
              onPointerMove={(e) => {
                if (!drawing.current) return;
                const p = boardPoint(e);
                const a = drawing.current;
                drawSeg(a.x, a.y, p.x, p.y, color, 4);
                sendData({ t: "d", x0: a.x, y0: a.y, x1: p.x, y1: p.y, c: color, w: 4 });
                drawing.current = p;
              }}
              onPointerUp={() => (drawing.current = null)}
              onPointerCancel={() => (drawing.current = null)}
            />
            <div className="flex items-center justify-center gap-3 rounded-b-3xl bg-slate-100 p-2 text-slate-900">
              {["#4f46e5", "#e11d48", "#059669", "#111827"].map((col) => (
                <button key={col} onClick={() => setColor(col)} aria-label={`צבע ${col}`} aria-pressed={color === col} style={{ background: col }} className={`h-8 w-8 rounded-full ${color === col ? "ring-4 ring-slate-400" : ""}`} />
              ))}
              <button onClick={() => { clearBoard(); sendData({ t: "clr" }); }} className="rounded-xl bg-white px-4 py-1.5 font-semibold shadow">🧽 ניקוי</button>
            </div>
          </div>

          {remoteCap && (
            <div role="status" aria-live="polite" className="absolute inset-x-6 bottom-24 mx-auto max-w-2xl rounded-2xl bg-black/75 px-5 py-3 text-center text-xl font-semibold">
              {remoteCap}
            </div>
          )}

          {capAsk && (
            <div role="alertdialog" aria-label="בקשה לכתוביות" className="absolute inset-x-6 top-20 z-10 mx-auto max-w-md rounded-3xl bg-slate-900 p-5 text-center shadow-2xl ring-1 ring-white/20">
              <p className="text-lg font-bold">🔤 {peerName} מבקש/ת כתוביות</p>
              <p className="mt-1 text-sm leading-6 text-slate-300">מה שתגידו יהפוך לטקסט על המסך של הצד השני. הטקסט נמחק בסוף השיחה, ונשארת רק רשימת נושאים קצרה בצ׳אט.</p>
              <div className="mt-4 flex gap-3">
                <button onClick={() => answerCaptions(true)} className="flex-1 rounded-2xl bg-emerald-500 py-2.5 font-bold">מסכים/ה</button>
                <button onClick={() => answerCaptions(false)} className="flex-1 rounded-2xl bg-white/10 py-2.5 font-bold">לא, תודה</button>
              </div>
            </div>
          )}
          {captioned && (
            <button onClick={() => { stopCaptioning(); sendData({ t: "capno" }); }} className="absolute bottom-6 start-6 z-10 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold">🔤 הדיבור שלכם מופיע ככתוביות · הפסקה</button>
          )}

          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            {floating.map((f) => (
              <span key={f.id} style={{ left: `${f.left}%` }} className="nm-float absolute bottom-24 text-5xl">{f.emoji}</span>
            ))}
          </div>

          <div className={`absolute bottom-4 end-4 h-36 w-28 overflow-hidden rounded-2xl border-2 bg-slate-800 shadow-xl sm:h-44 sm:w-36 ${localTalking ? "border-emerald-400" : "border-white/40"}`}>
            {hasMedia && !camOff ? (
              <video ref={attachLocal} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-3xl">{hasMedia ? "📷" : "🚫"}</div>
            )}
            <span className="absolute inset-x-0 bottom-0 bg-black/55 px-2 py-0.5 text-center text-xs">אתם {muted && "🔇"}{handUp && "✋"}</span>
          </div>
        </div>

        {chatOpen && (
          <aside aria-label="צ׳אט בשיחה" className="flex w-72 shrink-0 flex-col border-s border-white/10 bg-slate-900 sm:w-80">
            <div className="flex items-center justify-between px-4 py-3 font-bold">
              צ׳אט בשיחה
              <button onClick={toggleChat} aria-label="סגירת הצ׳אט" className="rounded-lg px-2 hover:bg-white/10">✕</button>
            </div>
            <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3">
              {chat.length === 0 && <li className="m-auto text-center text-sm text-slate-400">כתבו הודעה, היא תופיע אצל הצד השני</li>}
              {chat.map((m, i) => (
                <li key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.mine ? "self-start bg-indigo-600" : "self-end bg-white/10"}`}>{m.text}</li>
              ))}
            </ul>
            <form onSubmit={(e) => { e.preventDefault(); submitChat(); }} className="flex gap-2 p-3">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500} aria-label="הודעה בשיחה" placeholder="כתבו הודעה..." className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-white placeholder:text-slate-400" />
              <button className="rounded-xl bg-emerald-500 px-3 font-bold">שליחה</button>
            </form>
          </aside>
        )}
      </div>

      {demo && phase === "live" && (
        <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 px-4 pt-3">
          {youSaid && <span className="w-full text-center text-sm text-slate-400">שאלתם: {youSaid}</span>}
          {(demoBiz ? ["מה השכר לשעה?", "באילו שעות עובדים?", "צריך ניסיון?", "איך מתחילים?"] : ["מה המחיר לשיעור?", "מתי אתה פנוי?", "אפשר שיעור ניסיון?", "איפה השיעורים מתקיימים?"]).map((q) => (
            <button key={q} disabled={asking} onClick={() => askTeacher(q)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20 disabled:opacity-50">{q}</button>
          ))}
        </div>
      )}

      <div className="relative flex flex-wrap items-center justify-center gap-1 bg-slate-900 px-3 py-2">
        {reactOpen && (
          <div className="absolute -top-14 flex gap-1 rounded-full bg-slate-800 px-3 py-2 shadow-xl">
            {REACTIONS.map((e) => (
              <button key={e} onClick={() => sendReaction(e)} aria-label={`תגובה ${e}`} className="text-3xl transition hover:scale-125">{e}</button>
            ))}
          </div>
        )}
        <button onClick={toggleMute} disabled={!hasMedia} aria-pressed={muted} aria-label={muted ? "הפעלת מיקרופון" : "השתקה"} className={ctrl}>
          <span className={`${ctrlIcon} ${muted ? "bg-rose-600" : "bg-slate-700"}`}>{muted ? "🔇" : "🎤"}</span>{muted ? "בטל השתקה" : "השתקה"}
        </button>
        <button onClick={toggleCam} disabled={!canToggleCam} aria-pressed={camOff} aria-label={camOff ? "הפעלת מצלמה" : "כיבוי מצלמה"} className={ctrl}>
          <span className={`${ctrlIcon} ${camOff ? "bg-rose-600" : "bg-slate-700"}`}>{camOff ? "🚫" : "📷"}</span>{camOff ? "הפעל מצלמה" : "מצלמה"}
        </button>
        {!demo && (
          <button onClick={toggleShare} aria-pressed={sharing} aria-label="שיתוף מסך" className={ctrl}>
            <span className={`${ctrlIcon} ${sharing ? "bg-emerald-600" : "bg-slate-700"}`}>🖥️</span>{sharing ? "עצור שיתוף" : "שיתוף מסך"}
          </button>
        )}
        <button onClick={toggleChat} aria-pressed={chatOpen} aria-label="צ׳אט בשיחה" className={`${ctrl} relative`}>
          <span className={`${ctrlIcon} ${chatOpen ? "bg-emerald-600" : "bg-slate-700"}`}>💬</span>צ׳אט
          {unread > 0 && <span className="absolute end-2 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-[11px] font-bold">{unread}</span>}
        </button>
        <button onClick={() => setReactOpen((o) => !o)} aria-expanded={reactOpen} aria-label="תגובות" className={ctrl}>
          <span className={`${ctrlIcon} bg-slate-700`}>😀</span>תגובות
        </button>
        <button onClick={toggleHand} aria-pressed={handUp} aria-label="הרמת יד" className={ctrl}>
          <span className={`${ctrlIcon} ${handUp ? "bg-amber-500" : "bg-slate-700"}`}>✋</span>{handUp ? "הורד יד" : "הרמת יד"}
        </button>
        <button onClick={toggleBoard} aria-pressed={wbOpen} aria-label="לוח לבן" className={ctrl}>
          <span className={`${ctrlIcon} ${wbOpen ? "bg-emerald-600" : "bg-slate-700"}`}>🎨</span>לוח לבן
        </button>
        {!demo && (
          <button onClick={toggleCaps} aria-pressed={wantCaps} aria-label="כתוביות חיות" className={ctrl}>
            <span className={`${ctrlIcon} ${wantCaps ? "bg-emerald-600" : "bg-slate-700"}`}>🔤</span>כתוביות
          </button>
        )}
        <button onClick={toggleFullscreen} aria-pressed={fullscreen} aria-label="מסך מלא" className={ctrl}>
          <span className={`${ctrlIcon} bg-slate-700`}>{fullscreen ? "🗗" : "⛶"}</span>מסך מלא
        </button>
        <button onClick={hangUp} aria-label="סיום שיחה" className={ctrl}>
          <span className={`${ctrlIcon} bg-rose-600`}>📞</span>סיום
        </button>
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
      ctx.fillText(initials(name), cx, cy + 4);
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
