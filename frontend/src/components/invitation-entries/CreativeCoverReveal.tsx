"use client";

import { useState } from "react";

export type CreativeCoverStyle = "double-doors" | "silk-curtain" | "date-slot";

interface CreativeCoverRevealProps {
  styleType: CreativeCoverStyle;
  coupleNames: string;
  monogram: string;
  guestGreeting: string;
  targetDateIso: string;
  dateLabel: string;
  accent: string;
  bgTop: string;
  bgBottom: string;
  emblem?: "rings" | "crescent" | "lamp" | "heart";
  onOpen: () => void;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function parseTargetParts(iso: string): { day: string; month: string; year: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { day: "20", month: "DEC", year: "2027" };
  }
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: MONTHS[d.getMonth()] ?? "DEC",
    year: String(d.getFullYear()),
  };
}

export function CreativeCoverReveal({
  styleType,
  coupleNames,
  monogram,
  guestGreeting,
  targetDateIso,
  dateLabel,
  accent,
  bgTop,
  bgBottom,
  emblem = "rings",
  onOpen,
}: CreativeCoverRevealProps) {
  const [opening, setOpening] = useState(false);

  // Date Slot state
  const target = parseTargetParts(targetDateIso);
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState(false);
  const [reelDay, setReelDay] = useState("07");
  const [reelMonth, setReelMonth] = useState("MAY");
  const [reelYear, setReelYear] = useState("2026");

  function triggerOpen() {
    if (opening) return;
    setOpening(true);
    setTimeout(() => {
      onOpen();
    }, 920);
  }

  function pullSlotLever() {
    if (spinning) return;
    setSpinning(true);
    setLanded(false);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < 10) {
        setReelDay(String((step * 3) % 28 + 1).padStart(2, "0"));
      } else {
        setReelDay(target.day);
      }
      if (step < 15) {
        setReelMonth(MONTHS[step % 12] ?? "DEC");
      } else {
        setReelMonth(target.month);
      }
      if (step < 20) {
        setReelYear(String(2025 + (step % 4)));
      } else {
        setReelYear(target.year);
        clearInterval(interval);
        setSpinning(false);
        setLanded(true);
      }
    }, 75);
  }

  if (styleType === "date-slot") {
    return (
      <div
        className={`absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center transition-all duration-700 ${
          opening ? "scale-105 opacity-0 pointer-events-none" : "opacity-100"
        }`}
        style={{
          background: `radial-gradient(circle at 50% 25%, ${bgTop} 0%, ${bgBottom} 100%)`,
        }}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.26em]" style={{ color: accent }}>
          {guestGreeting}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-[#2b1e24]">{coupleNames}</h2>
        <p className="mt-1 text-xs text-[#6b555f]">Pull the lever to reveal our lucky wedding date</p>

        {/* Vintage Blush & Gold Slot Machine Frame */}
        <div
          className="relative mt-6 w-full max-w-[270px] rounded-3xl border-2 bg-white/90 p-4 shadow-[0_20px_50px_rgba(92,50,68,0.18)]"
          style={{ borderColor: accent }}
        >
          <div className="mb-2 flex items-center justify-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#7a5a68]">
              SAVE THE DATE
            </span>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-amber-200/70 bg-[#fffaf7] p-2.5 shadow-inner">
            {[
              { label: "DAY", val: reelDay },
              { label: "MONTH", val: reelMonth },
              { label: "YEAR", val: reelYear },
            ].map((r) => (
              <div
                key={r.label}
                className="flex flex-col items-center justify-center rounded-xl border border-rose-200/70 bg-white py-3 shadow-sm"
              >
                <span className="text-[8px] font-bold tracking-widest text-rose-400">{r.label}</span>
                <span
                  className={`mt-1 font-display text-xl font-extrabold text-[#2b1e24] transition-transform ${
                    spinning ? "scale-95 opacity-75" : "scale-100"
                  }`}
                >
                  {r.val}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {!landed ? (
              <button
                type="button"
                disabled={spinning}
                onClick={pullSlotLever}
                className="w-full rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
                style={{ backgroundColor: accent }}
              >
                {spinning ? "Spinning..." : "Pull Lever to Reveal ✦"}
              </button>
            ) : (
              <>
                <p className="text-[11px] font-semibold text-emerald-700">
                  ✦ Jackpot! {dateLabel} ✦
                </p>
                <button
                  type="button"
                  onClick={triggerOpen}
                  className="w-full rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-white shadow-md transition hover:brightness-105"
                  style={{ backgroundColor: accent }}
                >
                  Open Invitation →
                </button>
                <button
                  type="button"
                  onClick={pullSlotLever}
                  className="text-[10px] font-semibold uppercase tracking-widest text-[#7a5a68] hover:underline"
                >
                  Pull Again
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (styleType === "double-doors") {
    return (
      <div
        className={`absolute inset-0 z-30 overflow-hidden transition-opacity duration-700 ${
          opening ? "pointer-events-none" : ""
        }`}
        style={{ perspective: "1200px", background: "radial-gradient(circle, rgba(255,245,220,0.4) 0%, transparent 70%)" }}
      >
        {/* Left 3D Arch Door */}
        <div
          className="absolute inset-y-0 left-0 w-1/2 border-r transition-transform duration-[900ms] ease-in-out"
          style={{
            background: `linear-gradient(160deg, ${bgTop} 0%, ${bgBottom} 100%)`,
            borderColor: `${accent}66`,
            transformOrigin: "left center",
            transform: opening ? "rotateY(-108deg)" : "rotateY(0deg)",
          }}
        >
          <div
            className="m-4 h-[calc(100%-2rem)] rounded-tl-[999px] border"
            style={{ borderColor: `${accent}55` }}
          />
          <div
            className="absolute right-3 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border-2 shadow-inner"
            style={{ borderColor: accent }}
          />
        </div>

        {/* Right 3D Arch Door */}
        <div
          className="absolute inset-y-0 right-0 w-1/2 border-l transition-transform duration-[900ms] ease-in-out"
          style={{
            background: `linear-gradient(200deg, ${bgTop} 0%, ${bgBottom} 100%)`,
            borderColor: `${accent}66`,
            transformOrigin: "right center",
            transform: opening ? "rotateY(108deg)" : "rotateY(0deg)",
          }}
        >
          <div
            className="m-4 h-[calc(100%-2rem)] rounded-tr-[999px] border"
            style={{ borderColor: `${accent}55` }}
          />
          <div
            className="absolute left-3 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border-2 shadow-inner"
            style={{ borderColor: accent }}
          />
        </div>

        {/* Center Crest & Tap Button */}
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center p-6 text-center transition-all duration-500 ${
            opening ? "scale-110 opacity-0" : "opacity-100"
          }`}
        >
          <div
            className="rounded-2xl border bg-white/85 px-6 py-5 shadow-xl backdrop-blur-sm"
            style={{ borderColor: `${accent}66` }}
          >
            <p className="font-mono text-[9px] uppercase tracking-[0.24em]" style={{ color: accent }}>
              {guestGreeting}
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-[#2f2419]">{monogram}</p>
            <p className="mt-1 text-xs font-medium text-[#5f4d3b]">{coupleNames}</p>
            <button
              type="button"
              onClick={triggerOpen}
              className="mt-4 rounded-full px-5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white shadow-md transition hover:scale-105"
              style={{ backgroundColor: accent }}
            >
              Open The Doors
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default: "silk-curtain" (Emerald Mihrab Nikah & Marigold Mandapam)
  const symbolChar =
    emblem === "crescent" ? "☾✦" : emblem === "lamp" ? "🪔" : emblem === "heart" ? "♥" : "✦";

  return (
    <div className="absolute inset-0 z-30 overflow-hidden">
      {/* Left Silk Drape */}
      <div
        className="absolute inset-y-0 left-0 w-1/2 border-r transition-transform duration-[900ms] ease-in-out"
        style={{
          background: `linear-gradient(135deg, ${bgTop} 0%, ${bgBottom} 100%)`,
          borderColor: `${accent}55`,
          transform: opening ? "translateX(-105%)" : "translateX(0)",
        }}
      />
      {/* Right Silk Drape */}
      <div
        className="absolute inset-y-0 right-0 w-1/2 border-l transition-transform duration-[900ms] ease-in-out"
        style={{
          background: `linear-gradient(225deg, ${bgTop} 0%, ${bgBottom} 100%)`,
          borderColor: `${accent}55`,
          transform: opening ? "translateX(105%)" : "translateX(0)",
        }}
      />

      {/* Center Embossed Gold Seal */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center p-6 text-center transition-all duration-500 ${
          opening ? "scale-110 opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-amber-100/90">
          {guestGreeting}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-white drop-shadow">
          {coupleNames}
        </h2>

        <button
          type="button"
          onClick={triggerOpen}
          className="group mt-6 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 shadow-[0_12px_36px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105"
          style={{
            borderColor: accent,
            background: `radial-gradient(circle at 35% 30%, #fff4cf 0%, ${accent} 65%, #5c3d10 100%)`,
          }}
        >
          <span className="text-xl leading-none text-[#2a1a05]">{symbolChar}</span>
          <span className="mt-1 font-display text-xs font-bold tracking-widest text-[#2a1a05]">
            {monogram}
          </span>
        </button>

        <button
          type="button"
          onClick={triggerOpen}
          className="mt-5 rounded-full border border-amber-200/40 bg-black/30 px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-100 backdrop-blur-sm transition hover:bg-black/50"
        >
          Tap to Unseal Invitation
        </button>
      </div>
    </div>
  );
}
