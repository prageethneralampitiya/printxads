"use client";

import { useEffect, useRef, useState } from "react";
import type { NilameInviteData } from "@/components/NilameInvitation";
import {
  DEFAULT_VIDEO_CINEMA_CONFIG,
  VIDEO_CINEMA_THEMES,
  type VideoCinemaConfig,
} from "@/data/video-cinema-themes";

const DEFAULT_VIDEO_SRC = "/invitations-media/golden-doorway-arrival/video.mp4";
const DEFAULT_AUDIO_SRC = "/invitations-media/golden-doorway-arrival/audio.mp3";
// Exact moment in the 6.0s clip when the arched door is wide open and golden light floods out
const DEFAULT_STOP_AT_SEC = 5.75;
// Dreamy slow-motion playback speed (turns 6s clip into ~14s romantic walk)
const DEFAULT_PLAYBACK_RATE = 0.42;
// Smooth audio envelope settings (immediate gentle fade-in -> peak -> smooth fade-out before loop)
const PEAK_VOLUME = 0.75;
const FADE_IN_SEC = 1.2;
const FADE_OUT_SEC = 2.8;

// Single-active-audio guard so two previews can never overlap
let activeAudioInstance: HTMLAudioElement | null = null;

function buildGoogleCalendarUrl(title: string, targetDateIso: string, location: string): string {
  const start = new Date(targetDateIso);
  const validStart = Number.isNaN(start.getTime()) ? new Date("2027-12-20T09:18:00Z") : start;
  const end = new Date(validStart.getTime() + 4 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(validStart)}/${fmt(end)}`,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Golden Door Arrival — Slow-Motion Cinematic Video Invitation
 *
 * Choreography synced to `golden-door-arrival.mp4` (720x1280, 9:16, 6.0s):
 * - Video audio is permanently muted (`muted={true}`); soft romantic instrumental piano plays separately.
 * - 0.0s -> 5.75s (at 0.65x slow motion): Pure cinema — zero names or text while the bride & groom
 *   walk hand-in-hand down the rose-lit path and the enchanted arched doors swing open.
 * - At 5.75s (bright golden light): Video pauses cleanly right inside the luminous doorway glow.
 *   A warm golden-ivory halo blooms softly and the couple's editable names, date, time & venue
 *   fade in slowly, line-by-line, out of the light.
 */
export function LuxuryEnvelopeVideoInvitation({
  data,
  config,
  compact = false,
  fullscreen = false,
  autoPlayMusic = false,
  enabledSections,
  sectionOrder,
  dressCode,
  galleryImages,
  contacts,
}: {
  data: NilameInviteData;
  config?: Partial<VideoCinemaConfig>;
  compact?: boolean;
  fullscreen?: boolean;
  autoPlayMusic?: boolean;
  enabledSections?: Record<string, boolean>;
  sectionOrder?: string[];
  dressCode?: string;
  galleryImages?: string[];
  contacts?: Array<{ label: string; phone: string }>;
}) {
  const mergedConfig: VideoCinemaConfig = {
    ...DEFAULT_VIDEO_CINEMA_CONFIG,
    ...config,
  };
  const theme = VIDEO_CINEMA_THEMES[mergedConfig.themeId] ?? VIDEO_CINEMA_THEMES["luxury-envelope-video"];
  const videoSrc = mergedConfig.customVideoUrl || theme.videoSrc || DEFAULT_VIDEO_SRC;
  // When a custom video is provided without a separate MP3, extract & play its embedded audio track via <audio>
  const audioSrc =
    mergedConfig.customAudioUrl ||
    mergedConfig.musicUrl ||
    (mergedConfig.customVideoUrl ? mergedConfig.customVideoUrl : theme.audioSrc || DEFAULT_AUDIO_SRC);
  const includeKiss = Boolean(mergedConfig.includeKissScene);
  const effectiveHasKiss = Boolean(mergedConfig.customHasKissScene ?? theme.hasKissScene);
  const effectiveNoKissStop = mergedConfig.customNoKissStopAtSec ?? theme.noKissStopAtSec;
  const effectiveBaseStop = mergedConfig.customStopAtSec ?? theme.stopAtSec ?? DEFAULT_STOP_AT_SEC;
  const stopAtSec =
    effectiveHasKiss && !includeKiss && effectiveNoKissStop !== undefined
      ? effectiveNoKissStop
      : effectiveBaseStop;
  const playbackRate = mergedConfig.customPlaybackRate ?? theme.playbackRate ?? DEFAULT_PLAYBACK_RATE;
  const overlayLayout = theme.overlayLayout ?? "center-veil";
  const isHighlightCenter = overlayLayout === "highlight-center";
  const show = (key: string) => (enabledSections ? enabledSections[key] !== false : true);
  const getOrder = (key: string, fallback: number) => {
    if (!sectionOrder?.length) return fallback;
    const idx = sectionOrder.indexOf(key);
    return idx >= 0 ? idx : fallback;
  };

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const [revealed, setRevealed] = useState(false);
  const [softFade, setSoftFade] = useState(false);
  const [revealStep, setRevealStep] = useState(0); // 0..5 slow staggered reveal after light stops
  const [musicOn, setMusicOn] = useState(autoPlayMusic);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [countdown, setCountdown] = useState({ d: "00", h: "00", m: "00", s: "00" });

  // Clean RSVP state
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

  const bInitial = (data.brideName.trim()[0] || "S").toUpperCase();
  const gInitial = (data.groomName.trim()[0] || "R").toUpperCase();

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Auto-start slow-motion muted video immediately when preview loads, and stop at bright golden light
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.playbackRate = playbackRate;

    if (reducedMotion) {
      const jumpToLight = () => {
        v.currentTime = stopAtSec;
        v.pause();
        setRevealed(true);
      };
      if (v.readyState >= 1) jumpToLight();
      else v.addEventListener("loadedmetadata", jumpToLight, { once: true });
      return;
    }

    const startSlowPlay = () => {
      v.muted = true;
      v.currentTime = 0;
      setRevealed(false);
      setSoftFade(false);
      v.playbackRate = playbackRate;
      void v.play().catch(() => {});
    };

    if (v.readyState >= 2) {
      startSlowPlay();
    } else {
      v.addEventListener("canplay", startSlowPlay, { once: true });
    }

    let rafId = 0;
    let fadeTriggered = false;
    const fadeLeadSec = 0.55;

    const watchFrame = () => {
      if (!v.paused) {
        const remaining = stopAtSec - v.currentTime;
        if (!fadeTriggered && remaining <= fadeLeadSec) {
          fadeTriggered = true;
          setSoftFade(true);
        }
        if (remaining <= 0) {
          v.pause();
          setRevealed(true);
          return;
        }
      }
      rafId = requestAnimationFrame(watchFrame);
    };
    rafId = requestAnimationFrame(watchFrame);

    return () => {
      cancelAnimationFrame(rafId);
      v.removeEventListener("canplay", startSlowPlay);
    };
  }, [reducedMotion, stopAtSec, playbackRate]);

  // Slow, dreamy staggered text reveal once the video stops in the bright golden light
  useEffect(() => {
    if (!revealed) {
      setRevealStep(0);
      return;
    }
    if (reducedMotion) {
      setRevealStep(5);
      return;
    }
    const timers = [
      setTimeout(() => setRevealStep(1), 220),
      setTimeout(() => setRevealStep(2), 850),
      setTimeout(() => setRevealStep(3), 1550),
      setTimeout(() => setRevealStep(4), 2200),
      setTimeout(() => setRevealStep(5), 2900),
    ];
    return () => timers.forEach(clearTimeout);
  }, [revealed, reducedMotion]);

  // Smooth cinematic audio controller:
  // - Never overlaps with other instances
  // - Gentle 350ms breath -> 3.5s smooth fade-in to PEAK_VOLUME -> 3.5s smooth fade-out before looping
  // - Cleans up listeners and stops audio immediately on unmount (e.g. closing Live Preview modal)
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.loop = false;

    let rafId = 0;
    let unlockCleanup: (() => void) | null = null;

    if (!musicOn) {
      el.pause();
      el.volume = 0;
      if (activeAudioInstance === el) activeAudioInstance = null;
      return;
    }

    const updateVolumeEnvelope = () => {
      if (!el.paused && Number.isFinite(el.duration) && el.duration > 0) {
        const t = el.currentTime;
        const remaining = el.duration - t;
        let factor = 1;
        if (t < FADE_IN_SEC) {
          // Immediate gentle rise from 0.15 -> 1.0 over 1.2s so music is audible right away
          const p = Math.max(0, Math.min(1, t / FADE_IN_SEC));
          factor = 0.15 + 0.85 * (p * (2 - p));
        } else if (remaining < FADE_OUT_SEC) {
          // Smooth ease-in-out fade out before restart
          const p = Math.max(0, Math.min(1, remaining / FADE_OUT_SEC));
          factor = p * p * (3 - 2 * p);
        }
        el.volume = Math.max(0, Math.min(1, factor * PEAK_VOLUME));
      }
      rafId = requestAnimationFrame(updateVolumeEnvelope);
    };

    const startPlayback = () => {
      // Pause any previously playing instance so sounds never overlap
      if (activeAudioInstance && activeAudioInstance !== el) {
        activeAudioInstance.pause();
        activeAudioInstance.volume = 0;
      }
      activeAudioInstance = el;
      el.volume = 0.12 * PEAK_VOLUME;
      void el
        .play()
        .then(() => {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(updateVolumeEnvelope);
        })
        .catch(() => {
          // Only attach gesture-unlock when this instance is meant to auto-play (modal or fullscreen)
          if (!autoPlayMusic) return;
          const unlock = () => {
            unlockCleanup?.();
            unlockCleanup = null;
            startPlayback();
          };
          window.addEventListener("pointerdown", unlock, { once: true });
          window.addEventListener("keydown", unlock, { once: true });
          unlockCleanup = () => {
            window.removeEventListener("pointerdown", unlock);
            window.removeEventListener("keydown", unlock);
          };
        });
    };

    // Start immediately inside the user click gesture (zero artificial delay)
    startPlayback();

    return () => {
      cancelAnimationFrame(rafId);
      unlockCleanup?.();
      el.pause();
      el.currentTime = 0;
      el.volume = 0;
      if (activeAudioInstance === el) activeAudioInstance = null;
    };
  }, [musicOn, autoPlayMusic]);

  // Countdown timer
  useEffect(() => {
    const tick = () => {
      const target = new Date(data.targetDateIso).getTime();
      const diff = Number.isNaN(target) ? 0 : Math.max(0, target - Date.now());
      const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
      setCountdown({
        d: pad(Math.floor(diff / 86_400_000)),
        h: pad(Math.floor((diff % 86_400_000) / 3_600_000)),
        m: pad(Math.floor((diff % 3_600_000) / 60_000)),
        s: pad(Math.floor((diff % 60_000) / 1000)),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data.targetDateIso]);

  function handleSkipToLight() {
    const v = videoRef.current;
    if (v) {
      v.currentTime = stopAtSec;
      v.pause();
    }
    setRevealed(true);
  }

  function handleReplay() {
    const v = videoRef.current;
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    setRevealed(false);
    setRevealStep(0);
    if (v) {
      v.muted = true;
      v.currentTime = 0;
      v.playbackRate = playbackRate;
      void v.play().catch(() => {});
    }
  }

  async function handleRsvp(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    if (data.onRsvpSubmit) {
      await data.onRsvpSubmit(
        rsvpName.trim(),
        `${rsvpAttending === "yes" ? "Attending" : "Declined"} (${rsvpGuests})`,
      );
    }
    setRsvpSent(true);
  }

  const calUrl = buildGoogleCalendarUrl(
    `${data.brideName} & ${data.groomName} Wedding`,
    data.targetDateIso,
    `${data.hotelTitle} ${data.hotelLocation}`,
  );

  const shellClass = fullscreen
    ? "relative mx-auto h-screen w-full overflow-hidden sm:h-[min(820px,calc(100vh-32px))] sm:w-[393px] sm:rounded-[42px] sm:border-[10px] sm:border-[#241d17] sm:shadow-[0_32px_90px_-18px_rgba(38,28,18,0.6)]"
    : compact
    ? "relative mx-auto h-[630px] w-full max-w-[340px] overflow-hidden rounded-[2rem] border-[6px] border-[#1f1f24] shadow-[0_24px_70px_rgba(0,0,0,0.5)]"
    : "relative mx-auto min-h-[780px] w-full max-w-[393px] overflow-hidden rounded-[2rem] border-[6px] border-[#1f1f24] shadow-[0_24px_70px_rgba(0,0,0,0.5)]";

  return (
    <div
      className={shellClass}
      style={{ backgroundColor: "#1b1410", color: "#3b2e23" }}
    >
      {/* Background "A Thousand Years" audio — smooth fade-in, gentle peak, fade-out & clean restart */}
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="auto"
        onEnded={(e) => {
          if (!musicOn) return;
          e.currentTarget.currentTime = 0;
          e.currentTarget.volume = 0;
          void e.currentTarget.play().catch(() => {});
        }}
        aria-hidden="true"
      />
      <style>{`
        @keyframes pxGoldenFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes pxGlowPulse {
          0%, 100% { opacity: 0.72; transform: scale(1); }
          50% { opacity: 0.9; transform: scale(1.04); }
        }
      `}</style>

      {/* SCROLLABLE INVITATION CONTAINER (hidden scrollbar for clean full-bleed framing) */}
      <div
        ref={scrollerRef}
        className="no-scrollbar relative h-full w-full overflow-y-auto overflow-x-hidden scroll-smooth"
      >
        {/* ============================================================
            STAGE 1: 9:16 SLOW-MOTION COUPLE WALK -> GOLDEN DOOR LIGHT REVEAL
           ============================================================ */}
        <section
          aria-label="Slow-motion golden doorway wedding arrival"
          className="relative aspect-[9/16] w-full overflow-hidden bg-[#1b1410]"
        >
          {/* Muted Slow-Motion Video (never plays embedded video audio; pauses cleanly at 5.75s) */}
          <video
            ref={videoRef}
            src={videoSrc}
            poster={mergedConfig.heroPosterUrl || theme.openingBackdropImg || theme.heroBackdropImg}
            muted
            playsInline
            preload="auto"
            onEnded={() => {
              setSoftFade(true);
              setRevealed(true);
            }}
            className="h-full w-full object-cover transition-transform duration-[1400ms] ease-out will-change-transform"
            style={{
              transform: softFade || revealed ? "scale(1.03)" : "scale(1)",
            }}
          />

          {/* Skip button ONLY while couple is walking (zero text or names shown yet!) */}
          {!revealed && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSkipToLight();
              }}
              className="absolute bottom-4 right-4 z-30 rounded-full border border-amber-200/45 bg-black/45 px-3.5 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-amber-50 backdrop-blur-sm transition hover:bg-black/70"
            >
              Skip →
            </button>
          )}

          {/* REVEAL BACKDROP:
              - "center-veil" (Golden Doorway): warm golden-ivory light blooms across the open doorway
              - "highlight-center" (Royal Kandyan Kiss): keeps the center kissing couple 100% CLEAR & highlighted,
                adding only delicate top & bottom edge feathering so text frames the kiss cleanly! */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-[1600ms] ease-out"
            style={{
              opacity: revealed || softFade ? 1 : 0,
              background: isHighlightCenter
                ? theme.isLight
                  ? "linear-gradient(180deg, rgba(255,250,242,0.88) 0%, rgba(255,250,242,0.52) 18%, rgba(255,250,242,0) 32%, rgba(255,250,242,0) 64%, rgba(246,239,228,0.72) 82%, rgba(244,235,217,0.96) 100%)"
                  : "linear-gradient(180deg, rgba(22,25,52,0.78) 0%, rgba(28,31,62,0.38) 19%, rgba(28,31,62,0) 34%, rgba(28,31,62,0) 64%, rgba(244,235,217,0.68) 84%, rgba(244,235,217,0.96) 100%)"
                : "radial-gradient(ellipse 85% 68% at 50% 42%, rgba(255, 248, 224, 0.90) 0%, rgba(250, 232, 185, 0.68) 42%, rgba(36, 25, 16, 0.52) 86%, rgba(27, 20, 16, 0.82) 100%)",
            }}
          />

          {/* Subtle Breathing Golden Halo Behind Couple Names (center-veil mode only) */}
          {revealed && !isHighlightCenter && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[38%] z-10 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
              style={{
                background: "radial-gradient(circle, rgba(255,244,205,0.75) 0%, transparent 70%)",
                animation: reducedMotion ? "none" : "pxGlowPulse 5s ease-in-out infinite",
              }}
            />
          )}

          {/* ============================================================
              UPPER TYPOGRAPHY LAYER
              - highlight-center: splits cleanly into TOP (Couple Names) + BOTTOM (Date/Time/Venue)
                so the couple's kissing moment in the center stays 100% unobstructed & spotlighted!
              - center-veil: emerges centered out of the bright golden doorway light.
             ============================================================ */}
          {isHighlightCenter ? (
            <div
              aria-live="polite"
              className={`pointer-events-none absolute inset-x-5 bottom-12 top-5 z-20 flex flex-col items-center justify-between text-center transition-opacity duration-1000 ${
                revealed ? "opacity-100" : "opacity-0"
              }`}
            >
              {/* TOP CROWN: Eyebrow & Couple Names cleanly above the kissing couple */}
              <div className="pt-1">
                <p
                  className={`font-mono text-[8px] font-semibold uppercase tracking-[0.28em] transition-all duration-[1000ms] ease-out ${
                    theme.isLight ? "text-[#7c5624]" : "text-[#f3d79b]"
                  }`}
                  style={{
                    opacity: revealStep >= 1 ? 1 : 0,
                    transform: revealStep >= 1 ? "translateY(0)" : "translateY(-8px)",
                  }}
                >
                  Together With Their Families
                </p>

                <div
                  className="mt-1.5 transition-all duration-[1200ms] ease-out"
                  style={{
                    opacity: revealStep >= 2 ? 1 : 0,
                    transform: revealStep >= 2 ? "translateY(0) scale(1)" : "translateY(-10px) scale(0.96)",
                    filter: revealStep >= 2 ? "blur(0px)" : "blur(6px)",
                  }}
                >
                  <h1
                    className={`font-serif text-[1.65rem] font-semibold uppercase leading-tight tracking-[0.1em] ${
                      theme.isLight
                        ? "text-[#321e12] drop-shadow-[0_2px_10px_rgba(255,250,242,0.95)]"
                        : "text-[#fffdf7] drop-shadow-[0_2px_14px_rgba(16,18,40,0.85)]"
                    }`}
                  >
                    {data.brideName}
                    <span
                      className={`mx-2 font-serif text-xl italic font-normal ${
                        theme.isLight ? "text-[#a6752b]" : "text-[#f3d79b]"
                      }`}
                    >
                      &amp;
                    </span>
                    {data.groomName}
                  </h1>
                </div>

                <p
                  className={`mt-1 font-mono text-[7.5px] font-semibold uppercase tracking-[0.24em] transition-all duration-[1000ms] ease-out ${
                    theme.isLight ? "text-[#6d4e2a]" : "text-[#fffaf0]/85"
                  }`}
                  style={{
                    opacity: revealStep >= 3 ? 1 : 0,
                    transform: revealStep >= 3 ? "translateY(0)" : "translateY(-6px)",
                  }}
                >
                  Joyfully Invite You To Their Wedding
                </p>
              </div>

              {/* BOTTOM RIBBON: Date, Time & Venue cleanly below the kiss (center stays 100% open!) */}
              <div
                className="w-full max-w-[275px] rounded-2xl border border-[#c49a47]/50 bg-[#fffbf4]/85 px-4 py-3 shadow-[0_12px_28px_-14px_rgba(50,32,20,0.4)] backdrop-blur-sm transition-all duration-[1200ms] ease-out"
                style={{
                  opacity: revealStep >= 4 ? 1 : 0,
                  transform: revealStep >= 4 ? "translateY(0)" : "translateY(14px)",
                  filter: revealStep >= 4 ? "blur(0px)" : "blur(5px)",
                }}
              >
                <p className="font-serif text-[13px] font-bold uppercase tracking-[0.14em] text-[#321e12]">
                  {data.dateLabel}
                </p>
                <p className="mt-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#9a6b24]">
                  {data.timeText}
                </p>
                <p className="mt-1 font-serif text-xs font-semibold tracking-[0.06em] text-[#3f2a1a]">
                  {data.hotelTitle}
                </p>
                <p className="font-serif text-[10px] italic text-[#6b5038]">
                  {data.hotelSubtitle} {data.hotelLocation}
                </p>
              </div>
            </div>
          ) : (
            <div
              aria-live="polite"
              className={`pointer-events-none absolute inset-x-7 inset-y-10 z-20 flex flex-col items-center justify-center text-center transition-opacity duration-1000 ${
                revealed ? "opacity-100" : "opacity-0"
              }`}
            >
              {/* Step 1: Eyebrow */}
              <p
                className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.28em] text-[#7a5b28] transition-all duration-[1100ms] ease-out"
                style={{
                  opacity: revealStep >= 1 ? 1 : 0,
                  transform: revealStep >= 1 ? "translateY(0)" : "translateY(12px)",
                  filter: revealStep >= 1 ? "blur(0px)" : "blur(6px)",
                }}
              >
                Together With Their Families
              </p>

              {/* Step 2: Couple Names emerging from the golden light */}
              <div
                className="mt-4 transition-all duration-[1300ms] ease-out"
                style={{
                  opacity: revealStep >= 2 ? 1 : 0,
                  transform: revealStep >= 2 ? "translateY(0) scale(1)" : "translateY(14px) scale(0.95)",
                  filter: revealStep >= 2 ? "blur(0px)" : "blur(8px)",
                }}
              >
                <h1 className="font-serif text-[2.05rem] font-semibold uppercase leading-[1.06] tracking-[0.12em] text-[#2f2114] drop-shadow-[0_2px_14px_rgba(255,246,214,0.95)]">
                  {data.brideName}
                </h1>
                <p className="my-1 font-serif text-2xl italic leading-none text-[#9a722c]">&amp;</p>
                <h2 className="font-serif text-[2.05rem] font-semibold uppercase leading-[1.06] tracking-[0.12em] text-[#2f2114] drop-shadow-[0_2px_14px_rgba(255,246,214,0.95)]">
                  {data.groomName}
                </h2>
              </div>

              {/* Step 3: Ornamental Divider & Invite Line */}
              <div
                className="mt-4 flex flex-col items-center transition-all duration-[1100ms] ease-out"
                style={{
                  opacity: revealStep >= 3 ? 1 : 0,
                  transform: revealStep >= 3 ? "translateY(0)" : "translateY(10px)",
                  filter: revealStep >= 3 ? "blur(0px)" : "blur(5px)",
                }}
              >
                <div className="flex items-center gap-2.5" aria-hidden="true">
                  <span className="h-px w-10 bg-[#9a722c]/65" />
                  <span className="text-[10px] text-[#9a722c]">✦</span>
                  <span className="h-px w-10 bg-[#9a722c]/65" />
                </div>
                <p className="mt-2.5 font-mono text-[8px] font-semibold uppercase tracking-[0.24em] text-[#5e4524]">
                  Joyfully Invite You To Their Wedding
                </p>
              </div>

              {/* Step 4: Date, Time & Venue */}
              <div
                className="mt-4 w-full max-w-[260px] rounded-2xl border border-[#b8924a]/45 bg-[#fffaf0]/78 px-4 py-3.5 shadow-[0_12px_30px_-14px_rgba(62,40,14,0.35)] backdrop-blur-sm transition-all duration-[1200ms] ease-out"
                style={{
                  opacity: revealStep >= 4 ? 1 : 0,
                  transform: revealStep >= 4 ? "translateY(0)" : "translateY(12px)",
                  filter: revealStep >= 4 ? "blur(0px)" : "blur(5px)",
                }}
              >
                <p className="font-serif text-sm font-bold uppercase tracking-[0.14em] text-[#2f2114]">
                  {data.dateLabel}
                </p>
                <p className="mt-1 font-mono text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#8a6526]">
                  {data.timeText}
                </p>
                <p className="mt-1.5 font-serif text-xs font-semibold tracking-[0.06em] text-[#3f2e1d]">
                  {data.hotelTitle}
                </p>
                <p className="font-serif text-[10.5px] italic text-[#634c33]">
                  {data.hotelSubtitle} {data.hotelLocation}
                </p>
              </div>
            </div>
          )}

          {/* Step 5: Scroll Cue */}
          {revealStep >= 5 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 flex justify-center"
              style={{ animation: reducedMotion ? "none" : "pxGoldenFloat 2.4s ease-in-out infinite" }}
            >
              <span className="rounded-full border border-[#d6b36b]/55 bg-[#fffaf0]/90 px-3.5 py-1 font-mono text-[8.5px] font-semibold uppercase tracking-[0.22em] text-[#3b2a19] shadow-sm backdrop-blur-sm">
                Scroll for details &amp; RSVP ↓
              </span>
            </div>
          )}

          {/* Soft bottom fade blending into the warm parchment details below */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-[#f4ebd9] to-transparent"
          />
        </section>

        {/* ============================================================
            STAGE 2: CLEAN, MINIMAL DETAILS & RSVP BELOW
           ============================================================ */}
        <div className="flex flex-col gap-6 bg-[#f4ebd9] px-5 pb-20 pt-4 text-center">
          {/* STORY / COUPLE MESSAGE */}
          {show("story") && (data.purposeText || data.brideParents || data.groomParents) && (
            <section
              id="lux-story"
              style={{ order: getOrder("story", 1) }}
              className="rounded-2xl border border-[#b8924a]/35 bg-[#fffaf0] p-5 shadow-sm"
            >
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#9a722c]">
                Our Story &amp; Blessings
              </p>
              {(data.brideParents || data.groomParents) && (
                <p className="mt-2 font-serif text-xs leading-relaxed text-[#634c33]">
                  {data.brideParents}
                  {data.brideParents && data.groomParents ? " & " : ""}
                  {data.groomParents}
                </p>
              )}
              {data.purposeText && (
                <p className="mt-2 font-serif text-sm leading-relaxed text-[#2f2114]">
                  {data.purposeText}
                </p>
              )}
            </section>
          )}

          {/* LIVE COUNTDOWN */}
          {show("countdown") && (
            <section id="lux-countdown" style={{ order: getOrder("countdown", 2) }} aria-label="Wedding countdown">
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.25em] text-[#8a6526]">
                Counting Down
              </p>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {[
                  { label: "Days", val: countdown.d },
                  { label: "Hrs", val: countdown.h },
                  { label: "Min", val: countdown.m },
                  { label: "Sec", val: countdown.s },
                ].map((u) => (
                  <div
                    key={u.label}
                    className="rounded-xl border border-[#b8924a]/35 bg-[#fffaf0] py-2.5 shadow-sm"
                  >
                    <p className="font-serif text-lg font-bold leading-none text-[#2f2114]">{u.val}</p>
                    <p className="mt-1 font-mono text-[8px] uppercase tracking-widest text-[#7a6144]">
                      {u.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* CLEAN WEDDING DETAILS (NAMES, DATE, TIME & VENUE) */}
          {(show("events") || show("venue")) && (
            <section
              id="lux-details"
              style={{ order: Math.min(getOrder("events", 3), getOrder("venue", 6)) }}
              className="rounded-2xl border border-[#b8924a]/35 bg-[#fffaf0] p-5 shadow-sm"
            >
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#9a722c]">
                Wedding Details
              </p>
              <p className="mt-2 font-serif text-xl font-bold text-[#2f2114]">
                {data.brideName} &amp; {data.groomName}
              </p>
              <p className="mt-1 font-serif text-sm font-semibold text-[#523d28]">{data.dateLabel}</p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#8a6526]">
                {data.timeText}
              </p>

              {show("events") && (mergedConfig.ceremonyTitle || mergedConfig.receptionTitle) && (
                <div className="mt-3.5 grid gap-2 border-t border-[#b8924a]/20 pt-3.5 text-left sm:grid-cols-2">
                  {mergedConfig.ceremonyTitle && (
                    <div className="rounded-xl border border-[#b8924a]/25 bg-white/80 p-3">
                      <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#9a722c]">
                        {mergedConfig.ceremonyTitle}
                      </p>
                      <p className="mt-0.5 font-serif text-xs text-[#2f2114]">
                        {mergedConfig.ceremonyTime}
                      </p>
                    </div>
                  )}
                  {mergedConfig.receptionTitle && (
                    <div className="rounded-xl border border-[#b8924a]/25 bg-white/80 p-3">
                      <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#9a722c]">
                        {mergedConfig.receptionTitle}
                      </p>
                      <p className="mt-0.5 font-serif text-xs text-[#2f2114]">
                        {mergedConfig.receptionTime}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {show("venue") && (
                <div id="lux-venue" className="my-3.5 border-t border-[#b8924a]/25 pt-3.5">
                  <p className="font-serif text-base font-bold text-[#2f2114]">{data.hotelTitle}</p>
                  <p className="font-serif text-xs text-[#634c33]">
                    {data.hotelSubtitle} {data.hotelLocation}
                  </p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <a
                  href={data.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-gradient-to-r from-[#876734] to-[#4a3519] px-4 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#fffaf0] shadow transition hover:opacity-90"
                >
                  Open Maps ↗
                </a>
                <a
                  href={calUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[#9a722c]/55 bg-white px-4 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#4a3519] transition hover:bg-[#f7eedc]"
                >
                  + Calendar
                </a>
              </div>
            </section>
          )}

          {/* DRESS CODE & COLOR PALETTE */}
          {show("dresscode") && (dressCode || mergedConfig.paletteSwatches?.length > 0) && (
            <section
              style={{ order: getOrder("dresscode", 4) }}
              className="rounded-2xl border border-[#b8924a]/35 bg-[#fffaf0] p-5 shadow-sm"
            >
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#9a722c]">
                Dress Code
              </p>
              {dressCode && (
                <p className="mt-2 font-serif text-sm text-[#2f2114]">{dressCode}</p>
              )}
              {mergedConfig.paletteSwatches?.length > 0 && (
                <div className="mt-3 flex items-center justify-center gap-2.5">
                  {mergedConfig.paletteSwatches.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      title={hex}
                      className="h-6 w-6 rounded-full border border-black/15 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PHOTO GALLERY */}
          {show("gallery") && galleryImages && galleryImages.length > 0 && (
            <section
              id="lux-gallery"
              style={{ order: getOrder("gallery", 5) }}
              className="rounded-2xl border border-[#b8924a]/35 bg-[#fffaf0] p-5 shadow-sm"
            >
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#9a722c]">
                Photo Gallery
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {galleryImages.map((src, i) => (
                  <div
                    key={`${src}-${i}`}
                    className="aspect-[4/5] overflow-hidden rounded-xl border border-[#b8924a]/25 bg-[#f4ebd9]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Gallery photo ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SIMPLE RSVP FORM */}
          {show("rsvp") && (
            <section
              id="lux-rsvp"
              style={{ order: getOrder("rsvp", 7) }}
              className="rounded-2xl border border-[#b8924a]/35 bg-[#fffaf0] p-5 text-left shadow-sm"
            >
              <p className="text-center font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#9a722c]">
                R.S.V.P
              </p>
              {rsvpSent ? (
                <div className="mt-3 rounded-xl bg-[#e9f0e8] p-3.5 text-center font-serif text-sm text-[#2d4732]">
                  Thank you, {rsvpName}! Your attendance has been confirmed.
                </div>
              ) : (
                <form onSubmit={handleRsvp} className="mt-3 space-y-3">
                  <input
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    required
                    placeholder="Your Full Name"
                    aria-label="Guest full name"
                    className="w-full rounded-lg border border-[#b8924a]/40 bg-white px-3 py-2 text-xs text-[#2f2114] focus:border-[#9a722c] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRsvpAttending("yes")}
                      className={`rounded-lg border py-2 text-[11px] font-semibold transition ${
                        rsvpAttending === "yes"
                          ? "border-[#5c4320] bg-[#5c4320] text-[#fffaf0]"
                          : "border-[#b8924a]/40 bg-white text-[#634c33]"
                      }`}
                    >
                      Joyfully Accepts
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpAttending("no")}
                      className={`rounded-lg border py-2 text-[11px] font-semibold transition ${
                        rsvpAttending === "no"
                          ? "border-[#5c4320] bg-[#5c4320] text-[#fffaf0]"
                          : "border-[#b8924a]/40 bg-white text-[#634c33]"
                      }`}
                    >
                      Regretfully Declines
                    </button>
                  </div>
                  {rsvpAttending === "yes" && (
                    <div className="flex items-center justify-between rounded-lg border border-[#b8924a]/35 bg-white px-3 py-1.5 text-xs">
                      <span className="text-[#634c33]">Guests Attending</span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          aria-label="Decrease guests"
                          onClick={() => setRsvpGuests((g) => Math.max(1, g - 1))}
                          className="h-6 w-6 rounded-full border border-[#b8924a]/50 font-bold text-[#2f2114]"
                        >
                          −
                        </button>
                        <span className="font-bold text-[#2f2114]">{rsvpGuests}</span>
                        <button
                          type="button"
                          aria-label="Increase guests"
                          onClick={() => setRsvpGuests((g) => Math.min(8, g + 1))}
                          className="h-6 w-6 rounded-full border border-[#b8924a]/50 font-bold text-[#2f2114]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-full bg-gradient-to-r from-[#876734] to-[#4a3519] py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#fffaf0] shadow transition hover:opacity-90"
                  >
                    Send My Reply
                  </button>
                </form>
              )}
            </section>
          )}

          {/* CONTACTS SECTION */}
          {show("contacts") && contacts && contacts.length > 0 && (
            <section
              style={{ order: getOrder("contacts", 8) }}
              className="rounded-2xl border border-[#b8924a]/35 bg-[#fffaf0] p-5 shadow-sm"
            >
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-[#9a722c]">
                Family Contacts
              </p>
              <div className="mt-3 space-y-2 text-xs">
                {contacts.map((c, i) => (
                  <div
                    key={`${c.label}-${i}`}
                    className="flex items-center justify-between rounded-xl border border-[#b8924a]/20 bg-white px-3.5 py-2"
                  >
                    <span className="font-semibold text-[#2f2114]">{c.label}</span>
                    <a
                      href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}
                      className="font-mono text-[11px] font-semibold text-[#8a6526] hover:underline"
                    >
                      {c.phone}
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* MINIMAL MONOGRAM FOOTER */}
          <footer style={{ order: 99 }} className="border-t border-[#b8924a]/30 pt-5 text-center">
            {data.endingText && (
              <p className="mb-3 font-serif text-xs italic text-[#634c33]">{data.endingText}</p>
            )}
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#b8924a]/50 bg-[#fffaf0]">
              <span className="font-serif text-xs font-bold tracking-wider text-[#4a3519]">
                {bInitial} &amp; {gInitial}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReplay}
              className="mt-3 rounded-full border border-[#b8924a]/50 bg-[#fffaf0] px-4 py-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#4a3519] hover:bg-[#f7eedc]"
            >
              ↻ Replay Entrance
            </button>
          </footer>
        </div>
      </div>

      {/* STICKY MOBILE-APP BOTTOM NAVIGATION BAR (inspired by invitation.lk) */}
      {revealed && (
        <nav
          aria-label="Invitation quick navigation"
          className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#b8924a]/30 bg-[#fffaf0]/95 px-2 py-2 text-[9px] font-bold uppercase tracking-wider text-[#5c4320] backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => scrollerRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
            className="px-2 py-1 hover:text-[#9a722c]"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() =>
              scrollerRef.current
                ?.querySelector("#lux-details")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="px-2 py-1 hover:text-[#9a722c]"
          >
            Details
          </button>
          <button
            type="button"
            onClick={() =>
              scrollerRef.current
                ?.querySelector("#lux-rsvp")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="rounded-full bg-[#876734] px-3 py-1.5 text-[#fffaf0] shadow-sm hover:opacity-90"
          >
            RSVP
          </button>
          <button
            type="button"
            onClick={() =>
              scrollerRef.current
                ?.querySelector("#lux-gallery")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="px-2 py-1 hover:text-[#9a722c]"
          >
            Gallery
          </button>
          <a
            href={data.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 hover:text-[#9a722c]"
          >
            Map
          </a>
        </nav>
      )}

      {/* FLOATING ROMANTIC BACKGROUND MUSIC TOGGLE (separate from muted video) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setMusicOn((m) => !m);
        }}
        aria-pressed={musicOn}
        aria-label={musicOn ? "Mute background music" : "Play background music"}
        className="absolute bottom-14 left-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-[#d6b36b]/55 bg-[#fffaf0]/90 text-xs text-[#3b2a19] shadow-md backdrop-blur transition hover:scale-105"
      >
        {musicOn ? "🔊" : "🔇"}
      </button>
    </div>
  );
}
