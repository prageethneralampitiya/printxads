"use client";

import { useEffect, useRef, useState } from "react";
import type { NilameInviteData } from "@/components/NilameInvitation";

export type LuxuryParticleStyle = "petals" | "sparkles" | "blush" | "silver";

export interface LuxuryTheme {
  bgDeep: string;
  bgBar: string;
  cardCream: string;
  gold: string;
  textLight: string;
  textDark: string;
  particle: LuxuryParticleStyle;
  isLight?: boolean;
}

export const LUXURY_THEMES: Record<string, LuxuryTheme> = {
  "royal-navy": {
    bgDeep: "#1c2b52",
    bgBar: "#141f3d",
    cardCream: "#fbf8f1",
    gold: "#d4b46a",
    textLight: "#f8f6f0",
    textDark: "#1c2b52",
    particle: "petals",
  },
  "blush-champagne": {
    bgDeep: "#4b2434",
    bgBar: "#361824",
    cardCream: "#fdf7f5",
    gold: "#e6b4a2",
    textLight: "#fdf6f4",
    textDark: "#4b2434",
    particle: "blush",
  },
  "burgundy-velvet": {
    bgDeep: "#3d0e1a",
    bgBar: "#290710",
    cardCream: "#fcf7ef",
    gold: "#dfb163",
    textLight: "#fdf8f0",
    textDark: "#3d0e1a",
    particle: "sparkles",
  },
  "ivory-pearl": {
    bgDeep: "#ece8df",
    bgBar: "#e0dacd",
    cardCream: "#ffffff",
    gold: "#a8863d",
    textLight: "#2a2722",
    textDark: "#2a2722",
    particle: "petals",
    isLight: true,
  },
  "sapphire-silver": {
    bgDeep: "#0e172a",
    bgBar: "#080e1a",
    cardCream: "#f8fafc",
    gold: "#cbd5e1",
    textLight: "#f8fafc",
    textDark: "#0e172a",
    particle: "silver",
  },
  "terracotta-copper": {
    bgDeep: "#4d2318",
    bgBar: "#36160e",
    cardCream: "#fdf8f2",
    gold: "#e29d65",
    textLight: "#fdf8f2",
    textDark: "#4d2318",
    particle: "sparkles",
  },
  "obsidian-seal": {
    bgDeep: "#151518",
    bgBar: "#0e0e11",
    cardCream: "#fbf8f1",
    gold: "#d4a853",
    textLight: "#f8f6f0",
    textDark: "#18181c",
    particle: "sparkles",
  },
  "emerald-silk": {
    bgDeep: "#0e382b",
    bgBar: "#09261d",
    cardCream: "#faf8f2",
    gold: "#d4af37",
    textLight: "#f6faf8",
    textDark: "#0e382b",
    particle: "petals",
  },
  "kandyan-gold": {
    bgDeep: "#3d121a",
    bgBar: "#280a10",
    cardCream: "#fbf6ed",
    gold: "#d6ad5c",
    textLight: "#fdf8f0",
    textDark: "#3d121a",
    particle: "sparkles",
  },
  "party-violet": {
    bgDeep: "#1e1642",
    bgBar: "#130d2b",
    cardCream: "#faf8ff",
    gold: "#c7b8ff",
    textLight: "#ffffff",
    textDark: "#1e1642",
    particle: "silver",
  },
};

function BotanicalSideSvg({ gold, flip = false }: { gold: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 90 320"
      className={`pointer-events-none h-72 w-20 opacity-45 ${flip ? "-scale-x-100" : ""}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Chrysanthemum / Floral cluster */}
      <g stroke={gold} strokeWidth="1.1">
        <path d="M5 40 C28 35, 45 55, 32 78 C20 65, 10 55, 5 40 Z" fill={`${gold}22`} />
        <path d="M12 65 C38 62, 56 80, 40 102 C25 90, 15 80, 12 65 Z" fill={`${gold}1a`} />
        <path d="M4 95 C25 98, 42 120, 26 140 C14 125, 8 112, 4 95 Z" fill={`${gold}22`} />
        <circle cx="14" cy="185" r="24" fill={`${gold}18`} strokeDasharray="3 2" />
        <circle cx="14" cy="185" r="14" fill={`${gold}26`} />
        <path d="M6 220 C30 218, 48 240, 32 262 C18 248, 10 235, 6 220 Z" fill={`${gold}1e`} />
        <path d="M2 258 C24 260, 38 282, 22 302 C10 288, 5 274, 2 258 Z" fill={`${gold}16`} />
      </g>
    </svg>
  );
}

export function LuxuryMobileInvitation({
  data,
  themeId = "royal-navy",
  compact = false,
  enabledSections,
  dressCode,
  galleryImages = [],
  contacts = [],
}: {
  data: NilameInviteData;
  themeId?: string;
  compact?: boolean;
  enabledSections?: Record<string, boolean>;
  sectionOrder?: string[];
  dressCode?: string;
  galleryImages?: string[];
  contacts?: Array<{ label: string; phone: string }>;
}) {
  const theme = LUXURY_THEMES[themeId] ?? LUXURY_THEMES["royal-navy"]!;
  const show = (key: string) => (enabledSections ? enabledSections[key] !== false : true);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const petalsRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chimeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [activeNav, setActiveNav] = useState<"home" | "details" | "rsvp" | "gallery" | "location">("home");
  const [musicOn, setMusicOn] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [countdown, setCountdown] = useState({ d: "00", h: "00", m: "00", s: "00" });

  // RSVP state
  const [rsvpName, setRsvpName] = useState(data.guestName ?? "");
  const [countryCode, setCountryCode] = useState("LK +94");
  const [rsvpPhone, setRsvpPhone] = useState(data.guestPhone ?? "");
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [guestCount, setGuestCount] = useState(data.guestPartySize ?? 1);
  useEffect(() => {
    if (data.guestName !== undefined) setRsvpName(data.guestName);
    if (data.guestPhone !== undefined) setRsvpPhone(data.guestPhone);
    if (data.guestPartySize !== undefined) setGuestCount(data.guestPartySize);
  }, [data.guestName, data.guestPhone, data.guestPartySize]);
  const [rsvpSending, setRsvpSending] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);

  // Guest Wishes Wall state
  const [wishes, setWishes] = useState<Array<{ id: string; author: string; text: string }>>([
    { id: "w1", author: "Nimali & Ruwan", text: "Wishing you both a lifetime of joy, love, and endless blessings!" },
  ]);
  const [wishAuthor, setWishAuthor] = useState("");
  const [wishText, setWishText] = useState("");

  const headingColor = theme.isLight ? theme.textDark : "#ffffff";
  const subTextColor = theme.isLight ? "rgba(42,39,34,0.75)" : "rgba(255,255,255,0.78)";
  const mutedTextColor = theme.isLight ? "rgba(42,39,34,0.6)" : "rgba(255,255,255,0.62)";
  const panelBg = theme.isLight ? "rgba(255,255,255,0.72)" : `${theme.bgBar}aa`;

  const bInitial = (data.brideName.trim()[0] || "S").toUpperCase();
  const gInitial = (data.groomName.trim()[0] || "S").toUpperCase();

  // Countdown timer
  useEffect(() => {
    const tick = () => {
      const target = new Date(data.targetDateIso).getTime();
      const diff = Math.max(0, target - Date.now());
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

  // Falling particles effect (petals, blush, sparkles, silver)
  useEffect(() => {
    const host = petalsRef.current;
    if (!host) return;
    const id = setInterval(() => {
      const el = document.createElement("div");
      const isSparkle = theme.particle === "sparkles" || theme.particle === "silver";
      const size = isSparkle ? Math.random() * 4 + 3 : Math.random() * 5 + 5;
      el.style.position = "absolute";
      el.style.top = "-12px";
      el.style.left = `${Math.random() * 100}%`;
      el.style.width = `${size}px`;
      el.style.height = isSparkle ? `${size}px` : `${size * 1.35}px`;
      el.style.borderRadius = isSparkle ? "9999px" : "70% 30% 70% 30%";
      el.style.background =
        theme.particle === "blush"
          ? "rgba(248, 200, 196, 0.72)"
          : theme.particle === "sparkles"
          ? `${theme.gold}cc`
          : theme.particle === "silver"
          ? "rgba(226, 232, 240, 0.75)"
          : theme.isLight
          ? `${theme.gold}88`
          : "rgba(255, 255, 255, 0.55)";
      el.style.boxShadow = `0 0 ${isSparkle ? 10 : 6}px ${theme.gold}66`;
      el.style.pointerEvents = "none";
      el.style.transition = `transform ${Math.random() * 3 + 4}s linear, opacity 1.2s ease`;
      host.appendChild(el);
      requestAnimationFrame(() => {
        const drift = (Math.random() - 0.5) * 60;
        el.style.transform = `translate(${drift}px, ${(host.clientHeight || 600) + 40}px) rotate(${Math.random() * 360}deg)`;
        el.style.opacity = "0";
      });
      setTimeout(() => el.remove(), 7200);
    }, 480);
    return () => clearInterval(id);
  }, [theme.gold, theme.particle, theme.isLight]);

  // Ambient Web Audio chime toggle
  useEffect(() => {
    if (!musicOn) {
      if (chimeTimerRef.current) clearInterval(chimeTimerRef.current);
      chimeTimerRef.current = null;
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      let step = 0;
      const playNote = () => {
        if (ctx.state === "suspended") void ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = notes[step % notes.length]!;
        step++;
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.45);
      };
      playNote();
      chimeTimerRef.current = setInterval(playNote, 1100);
    } catch {
      // Ignore audio errors if blocked
    }
    return () => {
      if (chimeTimerRef.current) clearInterval(chimeTimerRef.current);
    };
  }, [musicOn]);

  function scrollToSection(id: "home" | "details" | "rsvp" | "gallery" | "location") {
    setActiveNav(id);
    const container = scrollRef.current;
    const target = container?.querySelector(`[data-lux-section="${id}"]`) as HTMLElement | null;
    if (target && container) {
      container.scrollTo({ top: target.offsetTop - 52, behavior: "smooth" });
    }
  }

  function downloadIcs() {
    const start = new Date(data.targetDateIso);
    const end = new Date(start.getTime() + 4 * 3_600_000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${data.brideName} & ${data.groomName} Wedding`,
      `LOCATION:${data.hotelTitle}, ${data.hotelLocation}`,
      `DESCRIPTION:${data.venueText}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.brideName}-${data.groomName}-wedding.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleRsvpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim() || !rsvpPhone.trim()) return;
    setRsvpSending(true);
    try {
      await data.onRsvpSubmit?.(
        `${rsvpName.trim()} (${attending === "yes" ? `Attending · ${guestCount}` : "Declined"})`,
        `${countryCode} ${rsvpPhone.trim()}`,
      );
      setRsvpDone(true);
    } finally {
      setRsvpSending(false);
    }
  }

  return (
    <div
      className={`relative flex flex-col overflow-hidden select-none ${
        compact
          ? "h-[640px] w-full rounded-[32px] border-[6px] border-zinc-800 shadow-2xl"
          : "min-h-screen w-full max-w-md mx-auto shadow-2xl"
      }`}
      style={{
        backgroundColor: theme.bgDeep,
        color: theme.textLight,
        fontFamily: "'Montserrat', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      {/* Botanical side borders */}
      <div className="pointer-events-none absolute left-0 top-16 z-0">
        <BotanicalSideSvg gold={theme.gold} />
      </div>
      <div className="pointer-events-none absolute right-0 top-16 z-0">
        <BotanicalSideSvg gold={theme.gold} flip />
      </div>
      <div className="pointer-events-none absolute left-0 bottom-20 z-0">
        <BotanicalSideSvg gold={theme.gold} />
      </div>
      <div className="pointer-events-none absolute right-0 bottom-20 z-0">
        <BotanicalSideSvg gold={theme.gold} flip />
      </div>

      {/* Falling petals host */}
      <div ref={petalsRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" />

      {/* Top Sticky Monogram Bar */}
      <header
        className="relative z-20 flex h-12 shrink-0 items-center justify-center border-b backdrop-blur-md"
        style={{
          backgroundColor: `${theme.bgBar}ee`,
          borderColor: `${theme.gold}28`,
        }}
      >
        <span className="font-serif text-base tracking-[0.25em]" style={{ color: theme.textLight }}>
          {bInitial}
          <span className="mx-1 italic" style={{ color: theme.gold }}>
            &amp;
          </span>
          {gInitial}
        </span>
      </header>

      {/* Scrollable Body */}
      <div
        ref={scrollRef}
        className="no-scrollbar relative z-10 flex-1 space-y-6 overflow-y-auto px-4 pb-24 pt-5"
      >
        {/* HOME / HERO CARD */}
        {show("hero") && (
          <section data-lux-section="home" className="pt-1">
            <div
              className="rounded-3xl border px-5 py-8 text-center shadow-2xl backdrop-blur-md"
              style={{
                backgroundColor: panelBg,
                borderColor: `${theme.gold}44`,
              }}
            >
              <p
                className="text-[9px] font-semibold uppercase tracking-[0.28em]"
                style={{ color: theme.gold }}
              >
                Together With Their Families
              </p>

              <div className="my-5 space-y-1">
                <h1
                  className="font-serif text-3xl font-normal tracking-[0.12em] uppercase"
                  style={{ color: headingColor }}
                >
                  {data.brideName}
                </h1>
                <p className="font-serif text-sm italic" style={{ color: theme.gold }}>
                  and
                </p>
                <h2
                  className="font-serif text-3xl font-normal tracking-[0.12em] uppercase"
                  style={{ color: headingColor }}
                >
                  {data.groomName}
                </h2>
              </div>

              <p
                className="mx-auto max-w-[210px] font-serif text-xs italic leading-relaxed"
                style={{ color: subTextColor }}
              >
                {data.purposeText}
              </p>

              {/* Diamond Divider */}
              <div className="my-5 flex items-center justify-center gap-2">
                <span className="h-px w-10" style={{ backgroundColor: `${theme.gold}66` }} />
                <span className="text-[10px]" style={{ color: theme.gold }}>
                  ◇
                </span>
                <span className="h-px w-10" style={{ backgroundColor: `${theme.gold}66` }} />
              </div>

              <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: headingColor }}>
                {data.dateLabel}
              </p>
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.15em]" style={{ color: subTextColor }}>
                {data.timeText} · {data.hotelTitle}
              </p>
            </div>
          </section>
        )}

        {/* SAVE OUR DATE PILL */}
        <div
          className="rounded-2xl p-3.5 shadow-lg transition"
          style={{ backgroundColor: theme.cardCream, color: theme.textDark }}
        >
          <button
            type="button"
            onClick={() => setCalendarOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: theme.bgDeep }}
              >
                📅
              </div>
              <div>
                <p className="font-serif text-sm font-semibold">Save Our Date</p>
                <p className="text-[10px] opacity-70">Add the wedding to your calendar</p>
              </div>
            </div>
            <span className="text-xs opacity-60">{calendarOpen ? "▲" : "▼"}</span>
          </button>
          {calendarOpen && (
            <div className="mt-3 border-t border-black/10 pt-2.5 text-center">
              <button
                type="button"
                onClick={downloadIcs}
                className="rounded-full px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: theme.bgDeep }}
              >
                Download Calendar (.ics)
              </button>
            </div>
          )}
        </div>

        {/* COUNTDOWN */}
        {show("countdown") && (
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              [countdown.d, "Days"],
              [countdown.h, "Hours"],
              [countdown.m, "Mins"],
              [countdown.s, "Secs"],
            ].map(([val, lbl]) => (
              <div
                key={lbl}
                className="rounded-xl border py-2.5 backdrop-blur-sm"
                style={{
                  backgroundColor: `${theme.bgBar}99`,
                  borderColor: `${theme.gold}33`,
                }}
              >
                <p className="font-serif text-lg font-semibold" style={{ color: theme.gold }}>
                  {val}
                </p>
                <p className="text-[9px] uppercase tracking-widest text-white/65">{lbl}</p>
              </div>
            ))}
          </div>
        )}

        {/* DETAILS, TIMELINE & DRESS CODE */}
        {(show("events") || show("dresscode") || show("story")) && (
          <section
            data-lux-section="details"
            className="rounded-3xl border px-5 py-6 text-center backdrop-blur-sm"
            style={{
              backgroundColor: panelBg,
              borderColor: `${theme.gold}40`,
            }}
          >
            <p className="text-[9px] uppercase tracking-[0.28em]" style={{ color: mutedTextColor }}>
              Celebration Details
            </p>
            <h3 className="mt-1 font-serif text-xl tracking-wide" style={{ color: theme.gold }}>
              {data.hotelTitle}
            </h3>
            <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: subTextColor }}>
              {data.hotelSubtitle} {data.hotelLocation}
            </p>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: subTextColor }}>
              {data.venueText}
            </p>

            {/* The Day's Program Timeline */}
            <div className="mt-5 space-y-2.5 border-t pt-4 text-left" style={{ borderColor: `${theme.gold}30` }}>
              <p className="text-center text-[9px] font-bold uppercase tracking-[0.25em]" style={{ color: theme.gold }}>
                The Day&apos;s Program
              </p>
              {[
                { time: "Arrival", label: "Welcome & Refreshments" },
                { time: data.timeText.split("·")[0]?.trim() || "Ceremony", label: "Main Ceremony & Vows" },
                { time: "Evening", label: "Banquet Dinner & Celebration" },
              ].map((step, idx) => (
                <div key={idx} className="flex items-center gap-3 text-xs">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: theme.gold }}
                  />
                  <span className="font-semibold" style={{ color: headingColor }}>
                    {step.time}
                  </span>
                  <span style={{ color: subTextColor }}>— {step.label}</span>
                </div>
              ))}
            </div>

            {show("dresscode") && dressCode && (
              <div
                className="mt-4 rounded-xl border px-3 py-2.5 text-[11px]"
                style={{
                  borderColor: `${theme.gold}40`,
                  backgroundColor: theme.isLight ? "rgba(255,255,255,0.65)" : `${theme.bgDeep}88`,
                }}
              >
                <span className="font-semibold uppercase tracking-wider" style={{ color: theme.gold }}>
                  Dress Code:{" "}
                </span>
                <span style={{ color: subTextColor }}>{dressCode}</span>
              </div>
            )}
          </section>
        )}

        {/* PHOTO GALLERY — Arch + Grid */}
        {show("gallery") && (
          <section data-lux-section="gallery" className="pt-2 text-center">
            <p className="text-[9px] uppercase tracking-[0.3em] text-white/70">
              Moments We Treasure
            </p>
            <h3 className="mt-1 font-serif text-xl tracking-[0.12em]">
              PHOTO <span style={{ color: theme.gold }}>GALLERY</span>
            </h3>
            <div className="my-3 flex items-center justify-center gap-2">
              <span className="h-px w-10" style={{ backgroundColor: `${theme.gold}66` }} />
              <span className="text-[10px]" style={{ color: theme.gold }}>
                ✦
              </span>
              <span className="h-px w-10" style={{ backgroundColor: `${theme.gold}66` }} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {/* Left Tall Arch Photo */}
              <div
                className="flex h-48 items-center justify-center overflow-hidden rounded-t-[999px] rounded-b-2xl shadow-lg"
                style={{ backgroundColor: theme.cardCream, color: theme.textDark }}
              >
                {galleryImages[0] ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={galleryImages[0]} alt="Couple gallery 1" className="h-full w-full object-cover" />
                ) : (
                  <div className="text-center opacity-50">
                    <p className="text-xl">🖼</p>
                    <p className="text-[9px] uppercase tracking-widest">Photo</p>
                  </div>
                )}
              </div>

              {/* Right Stacked Square Photos */}
              <div className="flex flex-col gap-3">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="flex h-[90px] items-center justify-center overflow-hidden rounded-xl shadow-lg"
                    style={{ backgroundColor: theme.cardCream, color: theme.textDark }}
                  >
                    {galleryImages[idx] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={galleryImages[idx]} alt={`Couple gallery ${idx + 1}`} className="h-full w-full object-cover" />
                    ) : (
                      <div className="text-center opacity-50">
                        <p className="text-base">🖼</p>
                        <p className="text-[8px] uppercase tracking-widest">Photo</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ARCH-TOPPED CREAM RSVP CARD */}
        {show("rsvp") && (
          <section data-lux-section="rsvp" className="pt-2">
            <p className="mb-3 text-center font-serif text-xs leading-relaxed text-white/80">
              It would mean so much to have you with us. Please let us know if you can join the celebration.
            </p>
            <div
              className="rounded-t-[130px] rounded-b-3xl px-5 pb-7 pt-12 shadow-2xl"
              style={{ backgroundColor: theme.cardCream, color: theme.textDark }}
            >
              {rsvpDone ? (
                <div className="py-8 text-center">
                  <p className="text-2xl">✨</p>
                  <h4 className="mt-2 font-serif text-lg font-bold">Thank You!</h4>
                  <p className="mt-1 text-xs opacity-75">Your RSVP has been recorded.</p>
                </div>
              ) : (
                <form onSubmit={handleRsvpSubmit} className="space-y-4 text-left">
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1.5 w-full rounded-xl border border-black/15 bg-black/[0.03] px-3.5 py-2.5 text-xs outline-none focus:border-black/40"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">
                      Mobile Number
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="rounded-xl border border-black/15 bg-black/[0.03] px-2.5 py-2.5 text-xs outline-none"
                      >
                        <option value="LK +94">LK +94</option>
                        <option value="UK +44">UK +44</option>
                        <option value="AU +61">AU +61</option>
                        <option value="US +1">US +1</option>
                      </select>
                      <input
                        type="tel"
                        required
                        value={rsvpPhone}
                        onChange={(e) => setRsvpPhone(e.target.value)}
                        placeholder="77 XXX XXXX"
                        className="w-full rounded-xl border border-black/15 bg-black/[0.03] px-3.5 py-2.5 text-xs outline-none focus:border-black/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">
                      Will You Attend?
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAttending("yes")}
                        className="rounded-xl border px-3 py-3 text-center text-xs font-medium transition"
                        style={{
                          borderColor: attending === "yes" ? theme.bgDeep : "rgba(0,0,0,0.15)",
                          backgroundColor: attending === "yes" ? `${theme.bgDeep}14` : "transparent",
                        }}
                      >
                        Joyfully accepts
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttending("no")}
                        className="rounded-xl border px-3 py-3 text-center text-xs font-medium transition"
                        style={{
                          borderColor: attending === "no" ? theme.bgDeep : "rgba(0,0,0,0.15)",
                          backgroundColor: attending === "no" ? `${theme.bgDeep}14` : "transparent",
                        }}
                      >
                        Regretfully declines
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">
                      Number of Guests
                    </label>
                    <div className="mt-2 flex items-center justify-center gap-6">
                      <button
                        type="button"
                        onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-black/15 bg-black/[0.04] text-sm font-bold"
                      >
                        −
                      </button>
                      <span className="font-serif text-lg font-bold">{guestCount}</span>
                      <button
                        type="button"
                        onClick={() => setGuestCount((c) => Math.min(12, c + 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-black/15 bg-black/[0.04] text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={rsvpSending}
                    className="mt-2 w-full rounded-full py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white shadow-lg transition hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: theme.bgDeep }}
                  >
                    {rsvpSending ? "Sending..." : "➤ Send My Reply"}
                  </button>
                </form>
              )}
            </div>
          </section>
        )}

        {/* GUEST WISHES & BLESSINGS WALL */}
        <section
          className="rounded-3xl border px-5 py-5 backdrop-blur-sm"
          style={{
            backgroundColor: panelBg,
            borderColor: `${theme.gold}35`,
          }}
        >
          <p className="text-center text-[9px] uppercase tracking-[0.28em]" style={{ color: theme.gold }}>
            Wishes &amp; Blessings
          </p>
          <div className="mt-3 space-y-2 max-h-36 overflow-y-auto">
            {wishes.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border px-3 py-2 text-left text-[11px]"
                style={{
                  borderColor: `${theme.gold}28`,
                  backgroundColor: theme.isLight ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.18)",
                }}
              >
                <p className="font-semibold" style={{ color: theme.gold }}>
                  {w.author}
                </p>
                <p className="mt-0.5 italic" style={{ color: subTextColor }}>
                  &ldquo;{w.text}&rdquo;
                </p>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!wishAuthor.trim() || !wishText.trim()) return;
              setWishes((prev) => [
                { id: `w-${Date.now()}`, author: wishAuthor.trim(), text: wishText.trim() },
                ...prev,
              ]);
              setWishAuthor("");
              setWishText("");
            }}
            className="mt-3 space-y-2"
          >
            <input
              type="text"
              value={wishAuthor}
              onChange={(e) => setWishAuthor(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border px-3 py-1.5 text-[11px] outline-none"
              style={{
                borderColor: `${theme.gold}35`,
                backgroundColor: theme.isLight ? "#fff" : "rgba(255,255,255,0.08)",
                color: headingColor,
              }}
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="Leave a blessing for the couple..."
                className="w-full rounded-lg border px-3 py-1.5 text-[11px] outline-none"
                style={{
                  borderColor: `${theme.gold}35`,
                  backgroundColor: theme.isLight ? "#fff" : "rgba(255,255,255,0.08)",
                  color: headingColor,
                }}
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: theme.gold, color: theme.textDark }}
              >
                Post
              </button>
            </div>
          </form>
        </section>

        {/* LOCATION & CONTACTS */}
        {show("venue") && (
          <section
            data-lux-section="location"
            className="rounded-3xl border px-5 py-5 text-center backdrop-blur-sm"
            style={{
              backgroundColor: panelBg,
              borderColor: `${theme.gold}35`,
            }}
          >
            <p className="text-lg">📍</p>
            <h4 className="mt-1 font-serif text-base font-semibold" style={{ color: theme.gold }}>
              {data.hotelTitle}
            </h4>
            <p className="text-[11px] text-white/75">
              {data.hotelSubtitle} {data.hotelLocation}
            </p>
            <a
              href={data.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block rounded-full border px-5 py-2 text-[10px] font-bold uppercase tracking-widest transition hover:bg-white/10"
              style={{ borderColor: theme.gold, color: theme.gold }}
            >
              Open in Google Maps →
            </a>

            {show("contacts") && contacts.length > 0 && (
              <div className="mt-4 border-t border-white/10 pt-3 text-[11px] text-white/75 space-y-1">
                {contacts.map((c, idx) => (
                  <p key={idx}>
                    <span className="font-semibold text-white">{c.label}:</span> {c.phone}
                  </p>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Floating Audio Toggle Button */}
      <button
        type="button"
        onClick={() => setMusicOn((v) => !v)}
        aria-label={musicOn ? "Mute background chime" : "Play background chime"}
        className="absolute bottom-16 right-3.5 z-30 flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition hover:scale-105"
        style={{
          backgroundColor: `${theme.bgBar}dd`,
          borderColor: `${theme.gold}66`,
          color: theme.textLight,
        }}
      >
        {musicOn ? "🔊" : "🔈"}
      </button>

      {/* Bottom Sticky Navigation Bar */}
      <nav
        className="relative z-20 flex h-14 shrink-0 items-center justify-around border-t px-2 text-[8px] font-semibold uppercase tracking-widest"
        style={{
          backgroundColor: theme.bgBar,
          borderColor: `${theme.gold}28`,
        }}
      >
        {(
          [
            ["home", "🏠", "Home"],
            ["details", "📅", "Details"],
          ] as const
        ).map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollToSection(id)}
            className="flex flex-col items-center gap-0.5 transition"
            style={{ color: activeNav === id ? theme.gold : "rgba(255,255,255,0.65)" }}
          >
            <span className="text-sm">{icon}</span>
            <span>{label}</span>
          </button>
        ))}

        {/* Elevated Center Gold RSVP Button */}
        <button
          type="button"
          onClick={() => scrollToSection("rsvp")}
          className="-mt-5 flex flex-col items-center gap-0.5"
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full text-base shadow-xl ring-4"
            style={{
              backgroundColor: theme.gold,
              color: theme.bgBar,
              borderColor: theme.bgBar,
            }}
          >
            ✉
          </span>
          <span style={{ color: activeNav === "rsvp" ? theme.gold : "rgba(255,255,255,0.8)" }}>
            RSVP
          </span>
        </button>

        {(
          [
            ["gallery", "🖼", "Gallery"],
            ["location", "📍", "Location"],
          ] as const
        ).map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollToSection(id)}
            className="flex flex-col items-center gap-0.5 transition"
            style={{ color: activeNav === id ? theme.gold : "rgba(255,255,255,0.65)" }}
          >
            <span className="text-sm">{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
