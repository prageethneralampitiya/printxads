"use client";

import { useEffect, useRef, useState } from "react";
import { EnvelopeReveal } from "@/components/invitation-entries/EnvelopeReveal";
import { PetalBloom } from "@/components/invitation-entries/PetalBloom";
import { TypewriterReveal } from "@/components/invitation-entries/TypewriterReveal";
import { WaxSealReveal } from "@/components/invitation-entries/WaxSealReveal";
import { ScrollCinematic } from "@/components/invitation-entries/ScrollCinematic";

export interface NilameInviteData {
  greeting: string;
  dateLabel: string;
  targetDateIso: string;
  brideParents: string;
  brideName: string;
  groomParents: string;
  groomName: string;
  purposeText: string;
  timeText: string;
  hotelTitle: string;
  hotelSubtitle: string;
  hotelLocation: string;
  venueText: string;
  inviteHighlight: string;
  endingText: string;
  mapUrl: string;
  sliderLabel: string;
  bgFront?: string;
  bgDetails?: string;
  accentColor?: string;
  goldColor?: string;
  leftCharImg?: string;
  rightCharImg?: string;
  guestName?: string;
  guestPhone?: string;
  guestPartySize?: number;
  guestInviteType?: "SINGLE" | "COUPLE" | "FAMILY";
  onRsvpSubmit?: (name: string, contact: string) => Promise<void> | void;
}

export const DEFAULT_NILAME_DATA: NilameInviteData = {
  greeting: "ශ්‍රී සුභ මංගලම් !",
  dateLabel: "26 · JULY · 2026",
  targetDateIso: "2026-07-26T08:30:00+05:30",
  brideParents: "Mr. & Mrs. K.A. Kamal Kodithuwakku's beloved daughter",
  brideName: "Kasuni",
  groomParents: "Mr. & Mrs. K.M.D. Rupasinghe's beloved son",
  groomName: "Mahesh",
  purposeText: "With the joy of uniting in marriage on",
  timeText: "08:30 AM to 04:30 PM",
  hotelTitle: "SEETHAWAKA REGENCY",
  hotelSubtitle: "GRAND BALL ROOM",
  hotelLocation: "(Avissawella)",
  venueText: "We cordially invite you to grace our wedding celebration",
  inviteHighlight: "To You",
  endingText: "With warm respects & blessings.",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Seethawaka+Regency+Avissawella",
  sliderLabel: "Slide to bring them together",
  bgFront: "#f4ecee",
  bgDetails: "#fbf9f6",
  accentColor: "#ce2b59",
  goldColor: "#dfb163",
};

function MandalaTopSvg({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 300 95" className="mx-auto w-56 md:w-72" fill="none" aria-hidden="true">
      <path d="M150 92 C125 65, 95 60, 50 28 C85 38, 118 35, 150 5 C182 35, 215 38, 250 28 C205 60, 175 65, 150 92 Z" stroke={color} strokeWidth="1.5" fill={`${color}18`} />
      <circle cx="150" cy="42" r="22" stroke={color} strokeWidth="1.3" />
      <circle cx="150" cy="42" r="12" stroke={color} strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="150" cy="42" r="4" fill={color} />
      <path d="M20 12 Q85 45 150 12 Q215 45 280 12" stroke={color} strokeWidth="1.2" opacity="0.65" />
    </svg>
  );
}

function OrnamentalBottomSvg({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 400 26" className="h-6 w-full" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 13 Q25 2 50 13 T100 13 T150 13 T200 13 T250 13 T300 13 T350 13 T400 13" stroke={color} strokeWidth="1.6" fill="none" />
      <line x1="0" y1="22" x2="400" y2="22" stroke={color} strokeWidth="2.5" opacity="0.55" />
    </svg>
  );
}

function BrideSvg({ accent, gold }: { accent: string; gold: string }) {
  return (
    <svg viewBox="0 0 120 200" className="h-full w-auto drop-shadow-md" aria-label="Bride">
      {/* Hair & Kandyan Crown */}
      <circle cx="60" cy="36" r="16" fill="#231815" />
      <path d="M44 26 Q60 10 76 26" stroke={gold} strokeWidth="3" fill="none" />
      <circle cx="60" cy="18" r="4" fill={gold} />
      {/* Face */}
      <circle cx="60" cy="40" r="13" fill="#e5b899" />
      {/* Necklace */}
      <path d="M50 56 Q60 68 70 56" stroke={gold} strokeWidth="2.5" fill="none" />
      {/* Osariya / Saree */}
      <path d="M42 60 L78 60 L88 185 L34 185 Z" fill="#fbf9f6" stroke={gold} strokeWidth="1.5" />
      <path d="M42 60 L78 130 L78 185 L58 185 Z" fill={accent} opacity="0.88" />
      <path d="M42 60 L76 115" stroke={gold} strokeWidth="2.5" />
      {/* Bouquet */}
      <circle cx="76" cy="108" r="9" fill={accent} />
      <circle cx="72" cy="105" r="4" fill="#fff" opacity="0.85" />
    </svg>
  );
}

function GroomSvg({ accent, gold }: { accent: string; gold: string }) {
  return (
    <svg viewBox="0 0 120 200" className="h-full w-auto drop-shadow-md" aria-label="Groom">
      {/* Nilame Hat (Four-cornered Hat) */}
      <path d="M40 28 L60 12 L80 28 L76 34 L44 34 Z" fill="#fbf9f6" stroke={gold} strokeWidth="2" />
      <circle cx="60" cy="18" r="3.5" fill={gold} />
      {/* Face */}
      <circle cx="60" cy="44" r="13" fill="#dfa986" />
      {/* Nilame Jacket & Mul Anduma */}
      <path d="M36 62 L84 62 L92 185 L28 185 Z" fill="#fbf9f6" stroke={gold} strokeWidth="1.6" />
      <path d="M42 62 L78 62 L74 115 L46 115 Z" fill={accent} />
      {/* Gold Chains & Belt */}
      <path d="M46 66 Q60 88 74 66" stroke={gold} strokeWidth="2.5" fill="none" />
      <rect x="40" y="112" width="40" height="8" rx="2" fill={gold} />
    </svg>
  );
}

export type InvitationEntryType =
  | "slider"
  | "envelope"
  | "petal-bloom"
  | "typewriter"
  | "wax-seal"
  | "scroll-cinematic";

export function NilameInvitation({
  data,
  compact = false,
  enabledSections,
  dressCode,
  galleryImages,
  contacts,
  entryType = "slider",
}: {
  data: NilameInviteData;
  compact?: boolean;
  enabledSections?: Record<string, boolean>;
  sectionOrder?: string[];
  dressCode?: string;
  galleryImages?: string[];
  contacts?: Array<{ label: string; phone: string }>;
  entryType?: InvitationEntryType;
}) {
  const show = (key: string) => (enabledSections ? enabledSections[key] !== false : true);
  const [sliderVal, setSliderVal] = useState(0);
  const [cloudPhase, setCloudPhase] = useState<"idle" | "expand" | "clear">("idle");
  const [opened, setOpened] = useState(false);
  const [rsvpName, setRsvpName] = useState(data.guestName ?? "");
  const [rsvpContact, setRsvpContact] = useState(data.guestPhone ?? "");
  useEffect(() => {
    if (data.guestName !== undefined) setRsvpName(data.guestName);
    if (data.guestPhone !== undefined) setRsvpContact(data.guestPhone);
  }, [data.guestName, data.guestPhone]);
  const [rsvpSending, setRsvpSending] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);
  const [countdown, setCountdown] = useState({ d: "00", h: "00", m: "00", s: "00" });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const particleHostRef = useRef<HTMLDivElement | null>(null);

  const bgFront = data.bgFront ?? "#f4ecee";
  const bgDetails = data.bgDetails ?? "#fbf9f6";
  const accent = data.accentColor ?? "#ce2b59";
  const gold = data.goldColor ?? "#dfb163";

  // Reset when template changes in customizer
  useEffect(() => {
    setSliderVal(0);
    setCloudPhase("idle");
    setOpened(false);
    setRsvpDone(false);
  }, [data.bgFront, data.accentColor]);

  // Countdown timer
  useEffect(() => {
    const update = () => {
      const target = new Date(data.targetDateIso).getTime();
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
      setCountdown({ d: pad(d), h: pad(h), m: pad(m), s: pad(s) });
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [data.targetDateIso]);

  // Falling gold glitter particles on details page
  useEffect(() => {
    if (!opened) return;
    const host = particleHostRef.current;
    if (!host) return;

    const id = setInterval(() => {
      const el = document.createElement("div");
      const size = Math.random() * 5 + 4;
      el.style.position = "absolute";
      el.style.top = "-10px";
      el.style.left = `${Math.random() * 100}%`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = "9999px";
      el.style.background = `${gold}99`;
      el.style.pointerEvents = "none";
      el.style.zIndex = "5";
      el.style.transition = `transform ${Math.random() * 2.5 + 3.5}s linear, opacity 1s ease`;
      host.appendChild(el);
      requestAnimationFrame(() => {
        el.style.transform = `translateY(${host.clientHeight + 30}px) rotate(360deg)`;
      });
      setTimeout(() => el.remove(), 6500);
    }, 380);

    return () => clearInterval(id);
  }, [opened, gold]);

  function handleSlide(val: number) {
    if (opened || cloudPhase !== "idle") return;
    setSliderVal(val);
    if (val >= 98) {
      setCloudPhase("expand");
      setTimeout(() => {
        setOpened(true);
        setTimeout(() => {
          setCloudPhase("clear");
          setTimeout(() => setCloudPhase("idle"), 700);
        }, 250);
      }, 1100);
    }
  }

  async function handleRsvp(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim() || !rsvpContact.trim()) return;
    setRsvpSending(true);
    try {
      await data.onRsvpSubmit?.(rsvpName.trim(), rsvpContact.trim());
      setRsvpDone(true);
    } finally {
      setRsvpSending(false);
    }
  }

  // Bride glides toward groom across the stage
  const maxTravelPx = compact ? 115 : 220;
  const brideTranslateX = (sliderVal / 100) * maxTravelPx;

  return (
    <div
      className={`relative overflow-hidden text-center select-none ${
        compact ? "no-scrollbar h-[620px] w-full overflow-y-auto rounded-[28px] border-[6px] border-zinc-800 shadow-2xl" : "min-h-screen w-full"
      }`}
      style={{
        backgroundColor: opened ? bgDetails : bgFront,
        color: "#333333",
        fontFamily: "'Montserrat', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      {/* Cloud / Smoke Expansion Overlay */}
      <div
        className="pointer-events-none fixed left-1/2 top-1/2 z-50 rounded-full transition-all duration-1000 ease-in-out"
        style={{
          width: cloudPhase === "expand" ? "300vmax" : "0px",
          height: cloudPhase === "expand" ? "300vmax" : "0px",
          opacity: cloudPhase === "expand" ? 1 : 0,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(255,255,255,1) 30%, rgba(255,255,255,0.85) 60%, rgba(255,255,255,0) 85%)",
        }}
        aria-hidden="true"
      />

      {/* FRONT PAGE — routed by entryType */}
      {!opened ? (
        entryType === "envelope" ? (
          <div className={compact ? "h-[620px] flex items-center justify-center" : "min-h-screen flex items-center justify-center"}>
            <EnvelopeReveal
              accentColor={accent}
              goldColor={gold}
              brideName={data.brideName}
              groomName={data.groomName}
              dateLabel={data.dateLabel}
              onReveal={() => setOpened(true)}
              bgFront={bgFront}
            />
          </div>
        ) : entryType === "petal-bloom" ? (
          <div className={compact ? "h-[620px] flex items-center justify-center" : "min-h-screen flex items-center justify-center"}>
            <PetalBloom
              accentColor={accent}
              goldColor={gold}
              brideName={data.brideName}
              groomName={data.groomName}
              dateLabel={data.dateLabel}
              onReveal={() => setOpened(true)}
              bgFront={bgFront}
            />
          </div>
        ) : entryType === "typewriter" ? (
          <div className={compact ? "h-[620px] flex items-center justify-center" : "min-h-screen flex items-center justify-center"}>
            <TypewriterReveal
              accentColor={accent}
              goldColor={gold}
              brideName={data.brideName}
              groomName={data.groomName}
              dateLabel={data.dateLabel}
              greeting={data.greeting}
              onReveal={() => setOpened(true)}
              bgFront={bgFront}
            />
          </div>
        ) : entryType === "wax-seal" ? (
          <div className={compact ? "h-[620px] flex items-center justify-center" : "min-h-screen flex items-center justify-center"}>
            <WaxSealReveal
              accentColor={accent}
              goldColor={gold}
              brideName={data.brideName}
              groomName={data.groomName}
              dateLabel={data.dateLabel}
              onReveal={() => setOpened(true)}
              bgFront={bgFront}
            />
          </div>
        ) : entryType === "scroll-cinematic" ? (
          <div className={compact ? "h-[620px] overflow-hidden" : "min-h-screen overflow-hidden"} style={{ background: bgFront }}>
            <ScrollCinematic
              accentColor={accent}
              goldColor={gold}
              brideName={data.brideName}
              groomName={data.groomName}
              dateLabel={data.dateLabel}
              greeting={data.greeting}
              onReveal={() => setOpened(true)}
              bgFront={bgFront}
            />
          </div>
        ) : (
        /* DEFAULT: slider */
        <div
          className={`relative flex flex-col items-center justify-between px-4 pb-6 pt-4 ${
            compact ? "min-h-full" : "min-h-screen"
          }`}
          style={{
            backgroundColor: bgFront,
            backgroundImage: `radial-gradient(${gold}22 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
          }}
        >
          <MandalaTopSvg color={gold} />

          <div className="z-10 my-4">
            <h2 className="font-display text-3xl font-normal text-[#333] md:text-4xl">
              {data.greeting}
            </h2>
            <p
              className="mt-3 inline-block border-y px-5 py-1.5 text-xs font-semibold tracking-[0.25em]"
              style={{ borderColor: gold, color: accent }}
            >
              {data.dateLabel}
            </p>
          </div>

          {/* Characters Stage */}
          <div
            ref={stageRef}
            className={`relative z-10 mx-auto flex w-full items-end justify-between ${
              compact ? "h-44 max-w-[280px]" : "h-60 max-w-[480px]"
            }`}
          >
            <div
              className="relative z-20 h-full transition-transform duration-100 ease-out"
              style={{ transform: `translateX(${brideTranslateX}px)` }}
            >
              {data.leftCharImg ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={data.leftCharImg} alt="Bride" className="h-full w-auto object-contain" />
              ) : (
                <BrideSvg accent={accent} gold={gold} />
              )}
            </div>

            <div className="relative z-10 h-full">
              {data.rightCharImg ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={data.rightCharImg} alt="Groom" className="h-full w-auto object-contain" />
              ) : (
                <GroomSvg accent={accent} gold={gold} />
              )}
            </div>
          </div>

          {/* Interactive Drag Slider */}
          <div className="z-10 mt-4 w-full max-w-xs px-2">
            <p className="mb-2 text-[11px] uppercase tracking-[2px] text-[#777]">
              {data.sliderLabel}
            </p>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderVal}
              onChange={(e) => handleSlide(Number(e.target.value))}
              aria-label={data.sliderLabel}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#e0d8da] outline-none"
              style={{ accentColor: accent }}
            />
          </div>

          <div className="mt-4 w-full">
            <OrnamentalBottomSvg color={gold} />
          </div>
        </div>
        )
      ) : (
        /* DETAILS PAGE (INNER PAGE) */
        <div
          ref={particleHostRef}
          className="relative flex min-h-full flex-col items-center overflow-hidden px-5 pb-8 pt-4"
          style={{ backgroundColor: bgDetails }}
        >
          <MandalaTopSvg color={gold} />

          <div className="relative z-10 mt-6 w-full max-w-xl space-y-6 pb-8">
            {show("hero") && (
              <>
                <div>
                  <p className="text-sm leading-relaxed text-[#555] md:text-base">{data.brideParents}</p>
                  <h1 className="mt-1 font-display text-4xl font-normal md:text-5xl" style={{ color: accent }}>
                    {data.brideName}
                  </h1>
                </div>

                <div>
                  <p className="text-sm leading-relaxed text-[#555] md:text-base">{data.groomParents}</p>
                  <h2 className="mt-1 font-display text-4xl font-normal md:text-5xl" style={{ color: accent }}>
                    {data.groomName}
                  </h2>
                </div>

                <div className="mx-auto h-px w-16" style={{ backgroundColor: gold }} />
              </>
            )}

            {show("story") && (
              <div>
                <p className="text-base text-[#333] md:text-lg">{data.purposeText}</p>
                <p
                  className="mt-2 inline-block border-y px-5 py-1.5 text-sm font-semibold tracking-[0.25em]"
                  style={{ borderColor: gold, color: accent }}
                >
                  {data.dateLabel}
                </p>
              </div>
            )}

            {/* Countdown Timer */}
            {show("countdown") && (
              <div className="py-2">
                <p className="mb-3 text-[11px] uppercase tracking-[3px] text-[#888]">The Big Day Countdown</p>
                <div className="flex justify-center gap-3">
                  {(
                    [
                      [countdown.d, "Days"],
                      [countdown.h, "Hrs"],
                      [countdown.m, "Mins"],
                      [countdown.s, "Secs"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <div
                      key={lbl}
                      className="min-w-[58px] rounded-lg border border-[#f0eae1] bg-white/95 px-2.5 py-2.5 shadow-sm"
                    >
                      <span className="block text-xl font-semibold leading-none" style={{ color: accent }}>
                        {val}
                      </span>
                      <span className="mt-1 block text-[10px] uppercase tracking-wider text-[#999]">
                        {lbl}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {show("events") && (
              <div>
                <p className="text-base font-medium" style={{ color: gold }}>
                  {data.timeText}
                </p>
                <div className="mt-3 text-lg font-semibold tracking-[2px]" style={{ color: accent }}>
                  {data.hotelTitle}
                </div>
                <div className="text-xs font-medium tracking-[3px] text-[#333]">{data.hotelSubtitle}</div>
                <div className="mt-0.5 text-xs italic text-[#777]">{data.hotelLocation}</div>
                <p className="mt-3 text-sm text-[#555]">{data.venueText}</p>
              </div>
            )}

            {show("dresscode") && dressCode && (
              <div className="rounded-xl border border-[#eaddcd] bg-white/85 p-4 text-xs">
                <p className="font-semibold uppercase tracking-widest" style={{ color: accent }}>
                  Dress Code
                </p>
                <p className="mt-1 text-[#555]">{dressCode}</p>
              </div>
            )}

            {show("gallery") && galleryImages && galleryImages.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[3px] text-[#888]">Photo Gallery</p>
                <div className="grid grid-cols-2 gap-2">
                  {galleryImages.map((src, i) => (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={src + i}
                      src={src}
                      alt={`Gallery ${i + 1}`}
                      className="h-28 w-full rounded-lg border border-[#eaddcd] object-cover"
                    />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-display text-3xl" style={{ color: accent }}>
                {data.inviteHighlight}
              </h3>
              <p className="mt-1 text-sm text-[#333]">{data.endingText}</p>
            </div>

            {/* Google Maps Card */}
            {show("venue") && (
              <div className="rounded-xl border border-[#eaddcd] bg-white/95 p-5 shadow-sm">
                <div className="text-xl" aria-hidden="true">📍</div>
                <h4 className="mt-1 text-sm font-semibold tracking-wider text-[#333]">Wedding Venue Location</h4>
                <p className="mt-1 text-xs text-[#777]">Click below to open interactive directions on Google Maps</p>
                <a
                  href={data.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:opacity-90"
                  style={{ backgroundColor: accent }}
                >
                  Open Google Maps
                </a>
              </div>
            )}

            {/* RSVP Form */}
            {show("rsvp") && (
              <div className="rounded-xl border border-[#eaddcd] bg-white/95 p-6 text-left shadow-sm">
                <h3 className="text-center text-base font-semibold uppercase tracking-[2px] text-[#333]">
                  RSVP
                </h3>
                <p className="mt-1 text-center text-xs text-[#888]">
                  Please let us know if you will attend
                </p>

                {rsvpDone ? (
                  <p className="mt-5 text-center text-sm font-semibold" style={{ color: accent }}>
                    Thank you! Your RSVP has been sent.
                  </p>
                ) : (
                  <form onSubmit={handleRsvp} className="mt-5 space-y-4">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#555]">
                        Your Name
                      </label>
                      <input
                        required
                        value={rsvpName}
                        onChange={(e) => setRsvpName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full rounded-md border border-[#dcd1c4] bg-[#fbfaf8] px-3 py-2.5 text-sm text-[#333] outline-none focus:border-[#ce2b59]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#555]">
                        Contact Number
                      </label>
                      <input
                        required
                        type="tel"
                        value={rsvpContact}
                        onChange={(e) => setRsvpContact(e.target.value)}
                        placeholder="Enter phone number"
                        className="w-full rounded-md border border-[#dcd1c4] bg-[#fbfaf8] px-3 py-2.5 text-sm text-[#333] outline-none focus:border-[#ce2b59]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={rsvpSending}
                      className="w-full rounded-md bg-[#333] py-3 text-xs font-semibold uppercase tracking-[2px] text-white transition hover:opacity-90 disabled:opacity-50"
                    >
                      {rsvpSending ? "Sending..." : "Submit RSVP"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {show("contacts") && contacts && contacts.length > 0 && (
              <div className="rounded-xl border border-[#eaddcd] bg-white/85 p-4 text-xs">
                <p className="font-semibold uppercase tracking-widest" style={{ color: accent }}>
                  Contact Numbers
                </p>
                <div className="mt-2 space-y-1 text-[#555]">
                  {contacts.map((c, idx) => (
                    <p key={idx}>
                      <span className="font-semibold">{c.label}:</span> {c.phone}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setOpened(false);
                  setSliderVal(0);
                }}
                className="text-xs underline text-[#888] hover:text-[#333]"
              >
                ← Replay Front Slider
              </button>
              <p className="mt-4 text-[10px] uppercase tracking-[2px] text-[#a0a0a0]">
                All rights reserved for {data.brideName} &amp; {data.groomName} © {new Date().getFullYear()}
              </p>
            </div>
          </div>

          <div className="mt-auto w-full">
            <OrnamentalBottomSvg color={gold} />
          </div>
        </div>
      )}
    </div>
  );
}
