"use client";

import { useEffect, useRef, useState } from "react";
import type { NilameInviteData } from "@/components/NilameInvitation";
import { CinemaMotionCanvas } from "@/components/CinemaMotionCanvas";
import { CreativeCoverReveal } from "@/components/invitation-entries/CreativeCoverReveal";
import { ScrollCinemaStory } from "@/components/ScrollCinemaStory";
import { LuxuryEnvelopeVideoInvitation } from "@/components/LuxuryEnvelopeVideoInvitation";
import {
  DEFAULT_VIDEO_CINEMA_CONFIG,
  VIDEO_CINEMA_THEMES,
  type VideoCinemaConfig,
  type VideoCinemaTheme,
  type VideoCinemaThemeId,
} from "@/data/video-cinema-themes";

export { VIDEO_CINEMA_THEMES, type VideoCinemaTheme };

function ScrollRevealSection({
  rootRef,
  reducedMotion,
  children,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { root: rootRef.current, threshold: 0.14 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [rootRef, reducedMotion]);

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0)" : "translate3d(0, 22px, 0)",
        filter: visible ? "blur(0px)" : "blur(4px)",
        transition: reducedMotion
          ? "none"
          : "opacity 0.65s ease-out, transform 0.65s cubic-bezier(0.22,1,0.36,1), filter 0.65s ease-out",
      }}
    >
      {children}
    </div>
  );
}

function ScratchDateCard({
  dateLabel,
  accent,
  cardBg,
  textDark,
  reducedMotion,
}: {
  dateLabel: string;
  accent: string;
  cardBg: string;
  textDark: string;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef(0);
  const [revealed, setRevealed] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#e6cf98");
    grad.addColorStop(0.5, accent);
    grad.addColorStop(1, "#c49d52");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCRATCH TO REVEAL THE DATE", w / 2, h / 2 + 4);
  }, [accent, reducedMotion]);

  function scratchAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    strokesRef.current += 1;
    if (strokesRef.current >= 14) {
      setRevealed(true);
    }
  }

  return (
    <div
      className="relative mx-auto w-full max-w-[260px] overflow-hidden rounded-2xl border p-4 text-center shadow-inner"
      style={{ backgroundColor: cardBg, borderColor: `${accent}55` }}
    >
      <p className="text-[9px] font-bold uppercase tracking-[0.22em]" style={{ color: accent }}>
        Save The Date
      </p>
      <p className="mt-1.5 font-display text-base font-bold tracking-wide" style={{ color: textDark }}>
        {dateLabel}
      </p>
      {!revealed && (
        <canvas
          ref={canvasRef}
          width={260}
          height={78}
          aria-label="Scratch off gold foil to reveal wedding date"
          onPointerDown={(e) => {
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          className="absolute inset-0 h-full w-full cursor-pointer touch-none"
        />
      )}
      {!revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="sr-only focus:not-sr-only focus:absolute focus:bottom-1 focus:right-1 focus:rounded focus:bg-black/80 focus:px-2 focus:py-1 focus:text-[10px] focus:text-white"
        >
          Reveal wedding date
        </button>
      )}
    </div>
  );
}

function buildGoogleCalendarUrl(title: string, targetDateIso: string, location: string, details: string): string {
  const start = new Date(targetDateIso);
  const validStart = Number.isNaN(start.getTime()) ? new Date("2027-02-14T09:00:00Z") : start;
  const end = new Date(validStart.getTime() + 4 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(validStart)}/${fmt(end)}`,
    location,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const PETAL_SLOTS = [
  { left: "8%", delay: "0s", dur: "11s", size: 9 },
  { left: "22%", delay: "2.1s", dur: "13s", size: 7 },
  { left: "38%", delay: "4.2s", dur: "10s", size: 10 },
  { left: "55%", delay: "1.4s", dur: "14s", size: 8 },
  { left: "73%", delay: "3.5s", dur: "12s", size: 9 },
  { left: "88%", delay: "0.7s", dur: "11.5s", size: 7 },
];

export function VideoCinemaInvitation(props: {
  data: NilameInviteData;
  config?: Partial<VideoCinemaConfig>;
  themeId?: VideoCinemaThemeId;
  compact?: boolean;
  autoPlayMusic?: boolean;
  enabledSections?: Record<string, boolean>;
  sectionOrder?: string[];
  dressCode?: string;
  galleryImages?: string[];
  contacts?: Array<{ label: string; phone: string }>;
}) {
  const resolvedThemeId =
    props.themeId ?? props.config?.themeId ?? DEFAULT_VIDEO_CINEMA_CONFIG.themeId;

  if (VIDEO_CINEMA_THEMES[resolvedThemeId]?.videoSrc) {
    return (
      <LuxuryEnvelopeVideoInvitation
        data={props.data}
        config={{ ...DEFAULT_VIDEO_CINEMA_CONFIG, ...props.config, themeId: resolvedThemeId }}
        compact={props.compact}
        autoPlayMusic={props.autoPlayMusic}
        enabledSections={props.enabledSections}
        sectionOrder={props.sectionOrder}
        dressCode={props.dressCode}
        galleryImages={props.galleryImages}
        contacts={props.contacts}
      />
    );
  }

  return <StandardVideoCinemaInvitation {...props} />;
}

function StandardVideoCinemaInvitation({
  data,
  config,
  themeId,
  compact = false,
  enabledSections,
  dressCode,
  galleryImages = [],
  contacts = [],
}: {
  data: NilameInviteData;
  config?: Partial<VideoCinemaConfig>;
  themeId?: VideoCinemaThemeId;
  compact?: boolean;
  enabledSections?: Record<string, boolean>;
  sectionOrder?: string[];
  dressCode?: string;
  galleryImages?: string[];
  contacts?: Array<{ label: string; phone: string }>;
}) {
  const mergedConfig: VideoCinemaConfig = {
    ...DEFAULT_VIDEO_CINEMA_CONFIG,
    ...config,
    themeId: themeId ?? config?.themeId ?? DEFAULT_VIDEO_CINEMA_CONFIG.themeId,
  };

  const theme = VIDEO_CINEMA_THEMES[mergedConfig.themeId] ?? VIDEO_CINEMA_THEMES["ariya-pearl"];
  const show = (key: string) => (enabledSections ? enabledSections[key] !== false : true);

  const [phase, setPhase] = useState<"gate" | "opening" | "open">("gate");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [countdown, setCountdown] = useState({ d: "00", h: "00", m: "00", s: "00" });
  const [slideIdx, setSlideIdx] = useState(0);
  const [storyBookOpen, setStoryBookOpen] = useState(false);
  const [storyChapter, setStoryChapter] = useState(0);

  // RSVP state
  const [rsvpName, setRsvpName] = useState(
    data.guestName || mergedConfig.guestGreeting.replace(/^Dear\s+/i, ""),
  );
  const [rsvpAttending, setRsvpAttending] = useState<"yes" | "no">("yes");
  const [rsvpGuests, setRsvpGuests] = useState(data.guestPartySize ?? 2);
  const [rsvpSent, setRsvpSent] = useState(false);
  useEffect(() => {
    if (data.guestName) setRsvpName(data.guestName);
    if (data.guestPartySize !== undefined) setRsvpGuests(data.guestPartySize);
  }, [data.guestName, data.guestPartySize]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const openingVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chimeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const slides = galleryImages.length > 0 ? galleryImages : ["/images/invite-craft.jpg", "/images/hero-main.jpg"];
  const safeSlideIdx = slideIdx % slides.length;
  const bInitial = (data.brideName.trim()[0] || "S").toUpperCase();
  const gInitial = (data.groomName.trim()[0] || "R").toUpperCase();
  const cardTextDark = theme.isLight ? theme.textPrimary : "#241d17";

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Live countdown timer
  useEffect(() => {
    const tick = () => {
      const target = new Date(data.targetDateIso).getTime();
      const diff = Number.isNaN(target) ? 0 : Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
      setCountdown({ d: pad(d), h: pad(h), m: pad(m), s: pad(s) });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data.targetDateIso]);

  // Manage audio playback (custom MP3/WAV or gentle Web Audio fallback)
  useEffect(() => {
    if (mergedConfig.musicUrl) {
      const el = audioRef.current;
      if (!el) return;
      if (musicOn) {
        void el.play().catch(() => {});
      } else {
        el.pause();
      }
      return;
    }

    if (!musicOn) {
      if (chimeTimerRef.current) clearInterval(chimeTimerRef.current);
      chimeTimerRef.current = null;
      return;
    }

    const playNote = () => {
      try {
        const AudioCtor =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtor();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const notes = [392.0, 440.0, 493.88, 587.33, 659.25];
        const freq = notes[Math.floor(Math.random() * notes.length)] ?? 440;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 2.5);
      } catch {
        // Ignore audio context restrictions
      }
    };

    playNote();
    chimeTimerRef.current = setInterval(playNote, 2900);
    return () => {
      if (chimeTimerRef.current) clearInterval(chimeTimerRef.current);
      chimeTimerRef.current = null;
    };
  }, [musicOn, mergedConfig.musicUrl]);

  // Built-in opening animation timer (or plays pre-bundled theme MP4 if provided)
  useEffect(() => {
    if (phase !== "opening") return;
    if (mergedConfig.openingVideoUrl) {
      const v = openingVideoRef.current;
      if (v) {
        v.currentTime = 0;
        void v.play().catch(() => {
          setPhase("open");
        });
      }
      return;
    }
    const timer = setTimeout(() => setPhase("open"), reducedMotion ? 150 : 2800);
    return () => clearTimeout(timer);
  }, [phase, mergedConfig.openingVideoUrl, reducedMotion]);

  function handleOpenSeal() {
    setMusicOn(true);
    if (reducedMotion && !mergedConfig.openingVideoUrl) {
      setPhase("open");
      return;
    }
    setPhase("opening");
  }

  function handleReplay() {
    setMusicOn(false);
    setPhase("gate");
  }

  async function handleRsvp(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    if (data.onRsvpSubmit) {
      await data.onRsvpSubmit(rsvpName.trim(), `${rsvpAttending === "yes" ? "Attending" : "Declined"} (${rsvpGuests})`);
    }
    setRsvpSent(true);
  }

  const calUrl = buildGoogleCalendarUrl(
    `${data.brideName} & ${data.groomName} Wedding`,
    data.targetDateIso,
    `${data.hotelTitle} ${data.hotelLocation}`,
    data.venueText,
  );

  return (
    <div
      className={`relative mx-auto w-full overflow-hidden rounded-[2rem] border-[6px] border-[#1f1f24] shadow-[0_24px_70px_rgba(0,0,0,0.5)] ${
        compact ? "h-[630px] max-w-[340px]" : "min-h-[780px] max-w-[393px]"
      }`}
      style={{ backgroundColor: theme.pageBg, color: theme.textPrimary }}
    >
      {/* Inline scoped keyframes for lightweight ambient motion */}
      <style>{`
        @keyframes pxCinemaBreathe {
          0%, 100% { transform: scale(1); opacity: 0.92; }
          50% { transform: scale(1.06); opacity: 1; }
        }
        @keyframes pxCinemaKenBurns {
          0% { transform: scale(1) translate3d(0, 0, 0); }
          50% { transform: scale(1.1) translate3d(-1.5%, -1.5%, 0); }
          100% { transform: scale(1) translate3d(0, 0, 0); }
        }
        @keyframes pxCinemaBlurIn {
          0% { opacity: 0; filter: blur(8px); transform: translateY(10px); }
          100% { opacity: 1; filter: blur(0); transform: translateY(0); }
        }
        @keyframes pxCinemaPetal {
          0% { transform: translate3d(0, -10%, 0) rotate(0deg); opacity: 0; }
          12% { opacity: 0.85; }
          85% { opacity: 0.7; }
          100% { transform: translate3d(24px, 115%, 0) rotate(260deg); opacity: 0; }
        }
        @keyframes pxCurtainLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-100%); }
        }
        @keyframes pxCurtainRight {
          0% { transform: translateX(0); }
          100% { transform: translateX(100%); }
        }
      `}</style>

      {/* Hidden custom audio element unlocked on seal tap */}
      {mergedConfig.musicUrl && (
        <audio ref={audioRef} src={mergedConfig.musicUrl} loop preload="auto" aria-hidden="true" />
      )}

      {/* PHASE 1: CREATIVE COVER REVEAL OR FOLDED LINEN ENVELOPE & WAX SEAL GATE */}
      {phase === "gate" && theme.coverStyle ? (
        <CreativeCoverReveal
          styleType={theme.coverStyle}
          coupleNames={`${data.brideName} & ${data.groomName}`}
          monogram={`${data.brideName.charAt(0).toUpperCase()} & ${data.groomName.charAt(0).toUpperCase()}`}
          guestGreeting={data.guestName ? `Dear ${data.guestName}` : mergedConfig.guestGreeting}
          targetDateIso={data.targetDateIso}
          dateLabel={data.dateLabel}
          accent={theme.accent}
          bgTop={theme.envelopeTop}
          bgBottom={theme.envelopeBottom}
          emblem={theme.coverEmblem}
          onOpen={() => {
            setMusicOn(true);
            setPhase("open");
          }}
        />
      ) : phase === "gate" && (
        <div
          className="absolute inset-0 z-30 overflow-hidden text-center"
          style={{
            backgroundColor: theme.envelopeBottom,
            backgroundImage: theme.isLight
              ? "radial-gradient(circle at 22% 18%, rgba(255,255,255,0.48), transparent 58%), radial-gradient(circle at 82% 85%, rgba(90,72,48,0.14), transparent 55%)"
              : "radial-gradient(circle at 22% 18%, rgba(255,255,255,0.09), transparent 55%), radial-gradient(circle at 80% 85%, rgba(0,0,0,0.42), transparent 60%)",
          }}
        >
          {/* Subtle Tactile Linen Paper Fiber Grain */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.035) 0px, rgba(0,0,0,0.035) 1px, transparent 1px, transparent 5px)",
            }}
          />

          {/* Full Realistic Folded Envelope Geometry (Left, Right, Bottom Pocket + Top Flap Meeting at Center) */}
          <svg
            viewBox="0 0 400 700"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <filter id="pxFlapShadow" x="-15%" y="-10%" width="130%" height="135%">
                <feDropShadow dx="0" dy="10" stdDeviation="11" floodColor="#000000" floodOpacity={theme.isLight ? "0.18" : "0.48"} />
              </filter>
              <filter id="pxPocketShadow" x="-10%" y="-15%" width="120%" height="130%">
                <feDropShadow dx="0" dy="-5" stdDeviation="8" floodColor="#000000" floodOpacity={theme.isLight ? "0.1" : "0.32"} />
              </filter>
              <linearGradient id="pxTopFlapShade" x1="0" y1="0" x2="0.85" y2="1">
                <stop offset="0%" stopColor={theme.envelopeTop} />
                <stop offset="100%" stopColor={theme.envelopeBottom} />
              </linearGradient>
              <linearGradient id="pxRibbonGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={theme.sealRing} stopOpacity="0.12" />
                <stop offset="25%" stopColor={theme.sealRing} stopOpacity="0.34" />
                <stop offset="50%" stopColor="#fff8e3" stopOpacity="0.42" />
                <stop offset="75%" stopColor={theme.sealRing} stopOpacity="0.34" />
                <stop offset="100%" stopColor={theme.sealRing} stopOpacity="0.12" />
              </linearGradient>
            </defs>

            {/* Left & Right Side Envelope Folds */}
            <polygon points="0,0 185,350 0,700" fill={theme.envelopeBottom} opacity="0.92" />
            <polygon points="400,0 215,350 400,700" fill={theme.envelopeBottom} opacity="0.86" />
            <line x1="0" y1="700" x2="188" y2="356" stroke={theme.sealRing} strokeWidth="0.8" opacity="0.22" />
            <line x1="400" y1="700" x2="212" y2="356" stroke={theme.sealRing} strokeWidth="0.8" opacity="0.22" />

            {/* Lower Envelope Pocket Fold with Soft Upward Depth Shadow */}
            <path
              d="M 0 700 L 176 372 Q 200 350 224 372 L 400 700 Z"
              fill={theme.envelopeTop}
              opacity={theme.isLight ? "0.68" : "0.52"}
              filter="url(#pxPocketShadow)"
            />

            {/* Delicate Silk Satin Ribbon Band Across the Envelope Seam */}
            <rect x="0" y="336" width="400" height="28" fill="url(#pxRibbonGrad)" />
            <line x1="0" y1="336" x2="400" y2="336" stroke={theme.sealRing} strokeWidth="0.7" opacity="0.45" />
            <line x1="0" y1="364" x2="400" y2="364" stroke={theme.sealRing} strokeWidth="0.7" opacity="0.45" />

            {/* Top Triangular Flap Reaching Naturally Down to the Wax Seal at Center (y = 355) */}
            <path
              d="M -4 -4 L 404 -4 L 222 334 Q 200 364 178 334 Z"
              fill="url(#pxTopFlapShade)"
              filter="url(#pxFlapShadow)"
            />
            {/* Fine Gold Foil Inner Edge Bevel on Top Flap */}
            <path
              d="M 10 0 L 182 322 Q 200 347 218 322 L 390 0"
              fill="none"
              stroke={theme.sealRing}
              strokeWidth="1.15"
              opacity="0.48"
            />
          </svg>

          {/* TOP GREETING — Positioned Safely Inside the Wide Upper Flap (Zero Collision with Diagonal Seams) */}
          <div className="relative z-10 mx-auto max-w-[220px] px-4 pt-9">
            <p
              className="font-mono text-[8px] font-semibold uppercase tracking-[0.26em] opacity-85"
              style={{ color: theme.accent }}
            >
              You Are Invited
            </p>
            <p
              className="mt-1.5 font-serif text-xl font-semibold italic leading-snug"
              style={{ color: theme.textPrimary }}
            >
              {mergedConfig.guestGreeting}
            </p>
          </div>

          {/* CENTER ORGANIC 3D MOLTEN WAX SEAL SITTING RIGHT ON THE FLAP TIP (y = 50%) */}
          <div className="absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
            <button
              type="button"
              onClick={handleOpenSeal}
              aria-label={`Open invitation for ${data.brideName} and ${data.groomName}`}
              className="group relative flex h-28 w-28 cursor-pointer items-center justify-center transition-transform duration-300 hover:scale-105 active:scale-95 focus:outline-none"
              style={{
                animation: reducedMotion ? "none" : "pxCinemaBreathe 2.8s ease-in-out infinite",
              }}
            >
              {/* Organic Melted-Wax Rim + Realistic Specular Lighting SVG */}
              <svg
                viewBox="0 0 140 140"
                className="absolute inset-0 h-full w-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)]"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="pxWaxOuter" cx="34%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#fff3ce" />
                    <stop offset="32%" stopColor="#dfc07b" />
                    <stop offset="72%" stopColor="#b0883f" />
                    <stop offset="100%" stopColor="#6f501d" />
                  </radialGradient>
                  <radialGradient id="pxWaxInner" cx="62%" cy="66%" r="70%">
                    <stop offset="0%" stopColor="#e8cd8b" />
                    <stop offset="55%" stopColor="#bd964c" />
                    <stop offset="100%" stopColor="#7a5922" />
                  </radialGradient>
                </defs>
                {/* Irregular Hand-Poured Molten Wax Silhouette */}
                <path
                  d="M70 7 C88 6, 108 13, 120 26 C132 39, 136 58, 133 77 C130 96, 122 114, 106 124 C90 134, 70 136, 51 131 C32 126, 15 114, 9 95 C3 76, 6 54, 16 36 C26 18, 49 8, 70 7 Z"
                  fill="url(#pxWaxOuter)"
                />
                {/* Soft Specular Wax Rim Highlight */}
                <path
                  d="M25 42 C34 23, 56 14, 79 16"
                  fill="none"
                  stroke="#fff9e6"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.62"
                />
                {/* Recessed Stamped Medallion Ring */}
                <circle cx="70" cy="70" r="44" fill="url(#pxWaxInner)" stroke="#7b5a22" strokeWidth="2.2" />
                <circle cx="70" cy="70" r="38" fill="none" stroke="#f8e3ab" strokeWidth="1" opacity="0.65" />
              </svg>

              {/* Embossed Couple Monogram */}
              <span className="relative z-10 flex flex-col items-center justify-center">
                <span className="font-serif text-xl font-bold tracking-[0.14em] text-[#3a260a] drop-shadow-[0_1px_0_rgba(255,244,210,0.65)]">
                  {bInitial}&amp;{gInitial}
                </span>
                <span className="mt-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.24em] text-[#4e3410]/85">
                  Open
                </span>
              </span>
            </button>
          </div>

          {/* BREATHING PROMPT & LOWER COUPLE SIGNATURE */}
          <div className="pointer-events-none absolute inset-x-6 bottom-7 z-10 flex flex-col items-center">
            <p
              className="mb-8 font-mono text-[9px] font-semibold uppercase tracking-[0.26em]"
              style={{ color: theme.accent }}
            >
              {mergedConfig.sealPrompt}
            </p>
            <div className="mb-2 flex items-center gap-2" aria-hidden="true">
              <span className="h-px w-8" style={{ backgroundColor: `${theme.accent}66` }} />
              <span className="text-[9px]" style={{ color: theme.accent }}>✦</span>
              <span className="h-px w-8" style={{ backgroundColor: `${theme.accent}66` }} />
            </div>
            <p className="font-serif text-base font-semibold tracking-wide" style={{ color: theme.textPrimary }}>
              {data.brideName} &amp; {data.groomName}
            </p>
            <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.16em]" style={{ color: theme.textMuted }}>
              {data.dateLabel} · {data.hotelTitle}
            </p>
          </div>
        </div>
      )}

      {/* PHASE 2: BUILT-IN ANIMATED OPENING FILM SEQUENCE */}
      {phase === "opening" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-black">
          {mergedConfig.openingVideoUrl ? (
            <video
              ref={openingVideoRef}
              src={mergedConfig.openingVideoUrl}
              poster={mergedConfig.heroPosterUrl}
              playsInline
              muted
              preload="auto"
              onEnded={() => setPhase("open")}
              onError={() => setPhase("open")}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="relative flex h-full w-full items-center justify-center" style={{ backgroundColor: theme.pageBg }}>
              {/* Built-in Opening Scene: Photo-Cinema Ken Burns or 60 FPS Motion Canvas */}
              {theme.openingBackdropImg ? (
                <>
                  <img
                    src={theme.openingBackdropImg}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                    style={{
                      animation: reducedMotion ? "none" : "pxCinemaKenBurns 6s ease-out forwards",
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/45" />
                </>
              ) : (
                <CinemaMotionCanvas themeId={theme.id} mode="opening" reducedMotion={reducedMotion} />
              )}

              {/* Animated Silk Envelope Doors Parting */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 border-r shadow-2xl"
                style={{
                  backgroundColor: theme.envelopeBottom,
                  borderColor: `${theme.accent}77`,
                  animation: reducedMotion ? "none" : "pxCurtainLeft 1.75s cubic-bezier(0.77,0,0.18,1) 0.25s forwards",
                }}
              />
              <div
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-1/2 border-l shadow-2xl"
                style={{
                  backgroundColor: theme.envelopeBottom,
                  borderColor: `${theme.accent}77`,
                  animation: reducedMotion ? "none" : "pxCurtainRight 1.75s cubic-bezier(0.77,0,0.18,1) 0.25s forwards",
                }}
              />

              {/* Opening Film Title Reveal */}
              <div
                className="relative z-[5] px-6 text-center"
                style={{
                  animation: reducedMotion ? "none" : "pxCinemaBlurIn 1.1s ease-out 0.6s both",
                }}
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.32em]" style={{ color: theme.accent }}>
                  {data.greeting}
                </p>
                <p className="mt-3 font-display text-3xl font-bold leading-tight" style={{ color: theme.textPrimary }}>
                  {data.brideName}
                  <span className="mx-2 font-serif italic font-normal" style={{ color: theme.accent }}>
                    &amp;
                  </span>
                  {data.groomName}
                </p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.24em]" style={{ color: theme.textMuted }}>
                  {data.dateLabel}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setPhase("open")}
            className="absolute bottom-5 right-5 z-20 rounded-full border border-white/30 bg-black/55 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur hover:bg-black/80"
          >
            Skip intro →
          </button>
        </div>
      )}

      {/* PHASE 3: SCROLLABLE INTERACTIVE CINEMA INVITATION */}
      <div ref={scrollContainerRef} className="no-scrollbar relative h-full overflow-y-auto scroll-smooth">
        {/* Ambient Falling Petals */}
        {phase === "open" && mergedConfig.enablePetals && !reducedMotion && (
          <div className="pointer-events-none sticky top-0 z-20 h-0 w-full overflow-visible" aria-hidden="true">
            <div className="relative h-[620px] w-full overflow-hidden">
              {PETAL_SLOTS.map((p, idx) => (
                <span
                  key={idx}
                  className="absolute top-0 rounded-[70%_30%_70%_30%]"
                  style={{
                    left: p.left,
                    width: `${p.size}px`,
                    height: `${p.size * 1.3}px`,
                    backgroundColor: theme.petalColor,
                    animation: `pxCinemaPetal ${p.dur} linear ${p.delay} infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* HERO SECTION: SCROLL-SCRUBBED 3-SCENE ARRIVAL FILM OR BUILT-IN ANIMATED HERO */}
        {show("hero") &&
          (theme.hasScrollStory ? (
            <ScrollCinemaStory
              scrollContainerRef={scrollContainerRef}
              brideName={data.brideName}
              groomName={data.groomName}
              dateLabel={data.dateLabel}
              greeting={data.greeting}
              accent={theme.accent}
              pageBg={theme.pageBg}
              compact={compact}
              reducedMotion={reducedMotion}
            />
          ) : (
            <section className="relative flex min-h-[430px] flex-col items-center justify-end overflow-hidden px-5 pb-8 pt-12 text-center">
              {mergedConfig.heroVideoUrl ? (
                <video
                  src={mergedConfig.heroVideoUrl}
                  poster={mergedConfig.heroPosterUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : theme.heroBackdropImg ? (
                <img
                  src={theme.heroBackdropImg}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{
                    animation: reducedMotion ? "none" : "pxCinemaKenBurns 18s ease-in-out infinite",
                  }}
                />
              ) : (
                <CinemaMotionCanvas themeId={theme.id} mode="hero" reducedMotion={reducedMotion} />
              )}

              {/* Atmospheric Gradient Vignette */}
              <div
                className="absolute inset-0"
                style={{
                  background: theme.isLight
                    ? "linear-gradient(180deg, rgba(246,242,234,0.3) 0%, rgba(246,242,234,0.72) 55%, #f6f2ea 100%)"
                    : `linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.58) 60%, ${theme.pageBg} 100%)`,
                }}
              />

              <div
                className="relative z-10 w-full space-y-2.5"
                style={{
                  animation:
                    phase === "open" && !reducedMotion
                      ? "pxCinemaBlurIn 0.9s ease-out both"
                      : "none",
                }}
              >
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.28em]" style={{ color: theme.accent }}>
                  Together With Our Families
                </p>
                <h2 className="font-display text-3xl font-bold leading-tight tracking-tight" style={{ color: theme.textPrimary }}>
                  {data.brideName}
                  <span className="mx-2 font-serif italic font-normal" style={{ color: theme.accent }}>
                    &amp;
                  </span>
                  {data.groomName}
                </h2>
                <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
                  {data.greeting}
                </p>
                <div
                  className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-1 text-[10px] font-semibold uppercase tracking-widest"
                  style={{ borderColor: `${theme.accent}66`, color: theme.textPrimary }}
                >
                  <span>{data.dateLabel}</span>
                </div>
              </div>
            </section>
          ))}

        <div className="space-y-6 px-5 pb-20 pt-2">
          {/* LIVE COUNTDOWN */}
          {show("countdown") && (
            <ScrollRevealSection rootRef={scrollContainerRef} reducedMotion={reducedMotion}>
              <section aria-label="Wedding countdown" className="text-center">
              <p className="font-mono text-[9px] uppercase tracking-[0.25em]" style={{ color: theme.accent }}>
                Counting Down To Forever
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {[
                  { label: "Days", val: countdown.d },
                  { label: "Hrs", val: countdown.h },
                  { label: "Min", val: countdown.m },
                  { label: "Sec", val: countdown.s },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl border py-2.5"
                    style={{ backgroundColor: theme.surfaceBg, borderColor: `${theme.accent}33` }}
                  >
                    <p className="font-display text-lg font-bold leading-none" style={{ color: theme.textPrimary }}>
                      {unit.val}
                    </p>
                    <p className="mt-1 font-mono text-[8px] uppercase tracking-widest" style={{ color: theme.textMuted }}>
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>
            </ScrollRevealSection>
          )}

          {/* SCRATCH-TO-REVEAL DATE */}
          {mergedConfig.enableScratchDate && (
            <ScrollRevealSection rootRef={scrollContainerRef} reducedMotion={reducedMotion}>
              <section aria-label="Scratch to reveal date" className="space-y-2 text-center">
              <p className="font-mono text-[9px] uppercase tracking-[0.22em]" style={{ color: theme.accent }}>
                Interactive Keepsake
              </p>
              <ScratchDateCard
                dateLabel={data.dateLabel}
                accent={theme.accent}
                cardBg={theme.cardBg}
                textDark={cardTextDark}
                reducedMotion={reducedMotion}
              />
            </section>
            </ScrollRevealSection>
          )}

          {/* PERSONALIZED STORY / INTERACTIVE HARDCOVER BOOK */}
          {show("story") && (
            <ScrollRevealSection rootRef={scrollContainerRef} reducedMotion={reducedMotion}>
              {theme.storyCoupleImg ? (
                <section
                  className="rounded-2xl border p-5 text-center shadow-sm"
                  style={{ backgroundColor: theme.cardBg, borderColor: `${theme.accent}45`, color: cardTextDark }}
                >
                  <p className="font-mono text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                    Our Story
                  </p>
                  {!storyBookOpen ? (
                    <button
                      type="button"
                      onClick={() => setStoryBookOpen(true)}
                      className="mt-3 flex w-full flex-col items-center rounded-xl border p-3.5 transition hover:opacity-95"
                      style={{ borderColor: `${theme.accent}35` }}
                    >
                      <img
                        src={theme.storyCoupleImg}
                        alt={`${data.brideName} and ${data.groomName}`}
                        className="h-36 w-36 rounded-lg object-cover"
                      />
                      <p className="mt-3 font-display text-sm font-bold">
                        {data.brideName} &amp; {data.groomName}
                      </p>
                      <span
                        className="mt-2 rounded-full border px-3.5 py-1 text-[9px] font-bold uppercase tracking-[0.2em]"
                        style={{ borderColor: `${theme.accent}66`, color: theme.accent }}
                      >
                        Tap to Open Story Book
                      </span>
                    </button>
                  ) : (
                    (() => {
                      const chapters = [
                        { year: "2021", title: "First Met", body: data.venueText },
                        { year: "2023", title: "First Journey", body: "Walking side by side through every season taught us that home is wherever we are together." },
                        { year: "2025", title: "The Proposal", body: "Beneath golden-hour blossoms, a promise was made and answered with happy tears." },
                        { year: "Forever", title: "Our Wedding Day", body: `We cannot wait to celebrate with you at ${data.hotelTitle}.` },
                      ];
                      const cur = chapters[storyChapter % chapters.length]!;
                      return (
                        <div className="mt-3 rounded-xl border p-4 text-center" style={{ borderColor: `${theme.accent}35` }}>
                          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest opacity-65">
                            <span>Chapter {(storyChapter % chapters.length) + 1} / {chapters.length}</span>
                            <button type="button" onClick={() => setStoryBookOpen(false)} className="underline">
                              Close
                            </button>
                          </div>
                          <p className="mt-3 font-mono text-[10px] font-bold tracking-[0.22em]" style={{ color: theme.accent }}>
                            {cur.year}
                          </p>
                          <p className="mt-1 font-display text-sm font-bold">{cur.title}</p>
                          <p className="mt-2 text-xs leading-relaxed opacity-85">{cur.body}</p>
                          <div className="mt-4 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setStoryChapter((c) => (c - 1 + chapters.length) % chapters.length)}
                              className="rounded-full border px-3 py-1 text-[10px] font-semibold"
                              style={{ borderColor: `${theme.accent}55` }}
                            >
                              ‹ Prev
                            </button>
                            <button
                              type="button"
                              onClick={() => setStoryChapter((c) => (c + 1) % chapters.length)}
                              className="rounded-full border px-3 py-1 text-[10px] font-semibold"
                              style={{ borderColor: `${theme.accent}55` }}
                            >
                              Next ›
                            </button>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </section>
              ) : (
                <section
                  className="rounded-2xl border p-5 text-center shadow-sm"
                  style={{ backgroundColor: theme.cardBg, borderColor: `${theme.accent}35`, color: cardTextDark }}
                >
                  <p className="font-mono text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                    {mergedConfig.guestGreeting}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed opacity-85">{data.venueText}</p>
                  <div className="mt-3 border-t pt-3 text-[10px] opacity-70" style={{ borderColor: `${theme.accent}30` }}>
                    <p>{data.brideParents}</p>
                    <p className="mt-0.5">{data.groomParents}</p>
                  </div>
                </section>
              )}
            </ScrollRevealSection>
          )}

          {/* MULTI-EVENT SCHEDULE + ADD TO CALENDAR */}
          {show("events") && (
            <ScrollRevealSection rootRef={scrollContainerRef} reducedMotion={reducedMotion}>
              <section className="space-y-3">
              <p className="text-center font-mono text-[9px] uppercase tracking-[0.25em]" style={{ color: theme.accent }}>
                Wedding Schedule
              </p>
              <div className="grid gap-2.5">
                {[
                  { title: mergedConfig.ceremonyTitle, time: mergedConfig.ceremonyTime, place: data.hotelTitle },
                  { title: mergedConfig.receptionTitle, time: mergedConfig.receptionTime, place: `${data.hotelSubtitle} · ${data.hotelLocation}` },
                ].map((ev) => (
                  <div
                    key={ev.title}
                    className="rounded-2xl border p-4 text-center"
                    style={{ backgroundColor: theme.surfaceBg, borderColor: `${theme.accent}38` }}
                  >
                    <p className="font-display text-sm font-bold" style={{ color: theme.textPrimary }}>
                      {ev.title}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold" style={{ color: theme.accent }}>
                      {ev.time}
                    </p>
                    <p className="mt-0.5 text-[11px]" style={{ color: theme.textMuted }}>
                      {ev.place}
                    </p>
                  </div>
                ))}
              </div>
              <div className="text-center">
                <a
                  href={calUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest transition hover:opacity-85"
                  style={{ borderColor: theme.accent, color: theme.accent }}
                >
                  + Save to Google Calendar
                </a>
              </div>
            </section>
            </ScrollRevealSection>
          )}

          {/* DRESS CODE + COLOR PALETTE SWATCHES */}
          {show("dresscode") && (
            <section
              className="rounded-2xl border p-4 text-center"
              style={{ backgroundColor: theme.surfaceBg, borderColor: `${theme.accent}33` }}
            >
              <p className="font-mono text-[9px] uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                Dress Code &amp; Palette
              </p>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: theme.textPrimary }}>
                {dressCode || "Traditional Kandyan / Formal Evening Wear"}
              </p>
              {mergedConfig.paletteSwatches.length > 0 && (
                <div className="mt-3 flex items-center justify-center gap-2">
                  {mergedConfig.paletteSwatches.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      title={hex}
                      className="h-6 w-6 rounded-full border border-white/40 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PHOTO GALLERY CAROUSEL */}
          {show("gallery") && slides.length > 0 && (
            <section aria-roledescription="carousel" aria-label="Couple photo gallery" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[9px] uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                  Our Moments
                </p>
                <span className="font-mono text-[10px]" style={{ color: theme.textMuted }}>
                  0{safeSlideIdx + 1} / 0{slides.length}
                </span>
              </div>
              <div className="relative overflow-hidden rounded-2xl border" style={{ borderColor: `${theme.accent}44` }}>
                <img
                  src={slides[safeSlideIdx]}
                  alt={`Couple photo ${safeSlideIdx + 1}`}
                  className="h-48 w-full object-cover"
                />
                {slides.length > 1 && (
                  <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-xs text-white backdrop-blur hover:bg-black/80"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-xs text-white backdrop-blur hover:bg-black/80"
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VENUE & MAPS */}
          {show("venue") && (
            <section
              className="rounded-2xl border p-5 text-center"
              style={{ backgroundColor: theme.cardBg, borderColor: `${theme.accent}35`, color: cardTextDark }}
            >
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                Venue
              </p>
              <p className="mt-1.5 font-display text-base font-bold">{data.hotelTitle}</p>
              <p className="text-[11px] opacity-75">
                {data.hotelSubtitle} {data.hotelLocation}
              </p>
              <a
                href={data.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 inline-block rounded-full px-5 py-2 text-[10px] font-bold uppercase tracking-widest text-white shadow-sm transition hover:opacity-90"
                style={{ backgroundColor: theme.accent }}
              >
                Open in Google Maps ↗
              </a>
            </section>
          )}

          {/* RSVP FORM */}
          {show("rsvp") && (
            <section
              className="rounded-2xl border p-5"
              style={{ backgroundColor: theme.cardBg, borderColor: `${theme.accent}35`, color: cardTextDark }}
            >
              <p className="text-center font-mono text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                R.S.V.P
              </p>
              {rsvpSent ? (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-center text-xs font-medium text-emerald-900">
                  Thank you, {rsvpName}! Your RSVP has been recorded.
                </div>
              ) : (
                <form onSubmit={handleRsvp} className="mt-3 space-y-3">
                  <input
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    required
                    placeholder="Your Full Name"
                    aria-label="Guest full name"
                    className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-xs text-zinc-900 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRsvpAttending("yes")}
                      className={`rounded-lg border py-2 text-[11px] font-semibold transition ${
                        rsvpAttending === "yes" ? "text-white" : "border-black/15 text-zinc-700"
                      }`}
                      style={rsvpAttending === "yes" ? { backgroundColor: theme.accent, borderColor: theme.accent } : undefined}
                    >
                      Joyfully Accepts
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpAttending("no")}
                      className={`rounded-lg border py-2 text-[11px] font-semibold transition ${
                        rsvpAttending === "no" ? "bg-zinc-800 text-white border-zinc-800" : "border-black/15 text-zinc-700"
                      }`}
                    >
                      Regretfully Declines
                    </button>
                  </div>
                  {rsvpAttending === "yes" && (
                    <div className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-1.5 text-xs">
                      <span className="opacity-75">Guests Attending</span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          aria-label="Decrease guests"
                          onClick={() => setRsvpGuests((g) => Math.max(1, g - 1))}
                          className="h-6 w-6 rounded-full border border-black/20 font-bold"
                        >
                          −
                        </button>
                        <span className="font-bold">{rsvpGuests}</span>
                        <button
                          type="button"
                          aria-label="Increase guests"
                          onClick={() => setRsvpGuests((g) => Math.min(8, g + 1))}
                          className="h-6 w-6 rounded-full border border-black/20 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-full py-2.5 text-[11px] font-bold uppercase tracking-widest text-white shadow transition hover:opacity-90"
                    style={{ backgroundColor: theme.accent }}
                  >
                    Confirm Attendance
                  </button>
                </form>
              )}
            </section>
          )}

          {/* CONTACTS & REPLAY */}
          {show("contacts") && contacts.length > 0 && (
            <section className="space-y-2 text-center">
              <p className="font-mono text-[9px] uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                Family Contacts
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {contacts.map((c) => (
                  <a
                    key={`${c.label}-${c.phone}`}
                    href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}
                    className="rounded-full border px-3.5 py-1.5 text-[10px] font-semibold transition hover:opacity-80"
                    style={{ borderColor: `${theme.accent}55`, color: theme.textPrimary }}
                  >
                    Call {c.label}
                  </a>
                ))}
              </div>
            </section>
          )}

          <footer className="border-t pt-5 text-center" style={{ borderColor: `${theme.accent}30` }}>
            <p className="font-display text-lg font-bold" style={{ color: theme.accent }}>
              {bInitial} &amp; {gInitial}
            </p>
            <p className="mt-1 text-[10px]" style={{ color: theme.textMuted }}>
              {data.endingText}
            </p>
            <button
              type="button"
              onClick={handleReplay}
              className="mt-3 rounded-full border px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-80 hover:opacity-100"
              style={{ borderColor: `${theme.accent}55`, color: theme.textPrimary }}
            >
              ↻ Replay Wax Seal Opening
            </button>
          </footer>
        </div>
      </div>

      {/* FLOATING MUSIC TOGGLE ONCE OPENED */}
      {phase !== "gate" && (
        <button
          type="button"
          onClick={() => setMusicOn((m) => !m)}
          aria-pressed={musicOn}
          aria-label={musicOn ? "Mute invitation music" : "Play invitation music"}
          className="absolute bottom-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-xs text-white shadow-lg backdrop-blur transition hover:scale-105"
        >
          {musicOn ? "🔊" : "🔇"}
        </button>
      )}
    </div>
  );
}
