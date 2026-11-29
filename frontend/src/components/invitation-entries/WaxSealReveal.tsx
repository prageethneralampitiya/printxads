"use client";

import { useState } from "react";

interface WaxSealRevealProps {
  accentColor: string;
  goldColor: string;
  brideName: string;
  groomName: string;
  dateLabel: string;
  sealSymbol?: string;
  onReveal: () => void;
  bgFront: string;
}

export function WaxSealReveal({
  accentColor,
  goldColor,
  brideName,
  groomName,
  dateLabel,
  sealSymbol = "♥",
  onReveal,
  bgFront,
}: WaxSealRevealProps) {
  const [phase, setPhase] = useState<"idle" | "cracking" | "open">("idle");

  function handleTap() {
    if (phase !== "idle") return;
    setPhase("cracking");
    setTimeout(() => {
      setPhase("open");
      setTimeout(onReveal, 1000);
    }, 800);
  }

  return (
    <div
      className="flex flex-col items-center justify-center w-full h-full cursor-pointer select-none relative overflow-hidden"
      style={{ background: bgFront, minHeight: "100%" }}
      onClick={handleTap}
    >
      {/* Background pattern — subtle wavy lines */}
      <svg className="absolute inset-0 w-full h-full opacity-5 pointer-events-none" aria-hidden>
        {[...Array(12)].map((_, i) => (
          <line
            key={i}
            x1="0"
            y1={i * 40}
            x2="100%"
            y2={i * 40 + 20}
            stroke={goldColor}
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Folded letter card */}
      <div
        className="relative flex flex-col items-center transition-all duration-700"
        style={{
          width: 200,
          transform: phase === "open" ? "translateY(-12px)" : "translateY(0)",
        }}
      >
        {/* Paper layers (depth effect) */}
        {[3, 2, 1].map((depth) => (
          <div
            key={depth}
            className="absolute rounded-sm"
            style={{
              width: 185 + depth * 2,
              height: 240,
              top: depth * 3,
              background: `hsl(${40 + depth * 5}, 60%, ${97 - depth * 2}%)`,
              border: `1px solid ${goldColor}33`,
              borderRadius: 6,
            }}
          />
        ))}

        {/* Main card */}
        <div
          className="relative rounded-md shadow-xl flex flex-col items-center pt-8 pb-6 px-4"
          style={{
            width: 185,
            minHeight: 240,
            background: "#fffdf9",
            border: `1.5px solid ${goldColor}66`,
            borderRadius: 6,
            zIndex: 4,
          }}
        >
          {/* Top ornament */}
          <div className="mb-3">
            <svg viewBox="0 0 120 30" width="90" height="22">
              <path d="M0 15 Q30 2 60 15 T120 15" stroke={goldColor} strokeWidth="1.5" fill="none" />
              <circle cx="60" cy="8" r="4" fill={goldColor} opacity="0.7" />
            </svg>
          </div>

          <p className="text-[9px] uppercase tracking-[3px] mb-2" style={{ color: goldColor }}>
            You Are Cordially Invited
          </p>

          {/* Names — hidden until open */}
          <div
            className="transition-all duration-700 flex flex-col items-center"
            style={{ opacity: phase === "open" ? 1 : 0.15, transform: phase === "open" ? "scale(1)" : "scale(0.9)" }}
          >
            <p className="font-serif text-xl font-bold text-center" style={{ color: accentColor }}>
              {brideName}
            </p>
            <p className="text-xs my-1" style={{ color: goldColor }}>& </p>
            <p className="font-serif text-xl font-bold text-center" style={{ color: accentColor }}>
              {groomName}
            </p>
            <div className="mt-2 h-px w-16 opacity-40" style={{ background: goldColor }} />
            <p className="mt-2 text-[9px] uppercase tracking-[2px]" style={{ color: goldColor }}>
              {dateLabel}
            </p>
          </div>

          {/* Wax seal overlay */}
          <div
            className="absolute left-1/2 -translate-x-1/2 transition-all duration-700"
            style={{
              bottom: phase === "idle" ? "calc(50% - 30px)" : "-20px",
              zIndex: 10,
            }}
          >
            <div
              className="relative flex items-center justify-center rounded-full shadow-lg transition-all duration-500"
              style={{
                width: 56,
                height: 56,
                background: `radial-gradient(circle, ${accentColor} 0%, ${accentColor}cc 100%)`,
                transform: phase === "cracking" ? "scale(1.2) rotate(15deg)" : phase === "open" ? "scale(0.8) rotate(45deg)" : "scale(1)",
                opacity: phase === "open" ? 0.4 : 1,
              }}
            >
              {/* Seal rays */}
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="absolute"
                  style={{
                    width: 4,
                    height: 28,
                    top: "50%",
                    left: "50%",
                    marginLeft: -2,
                    marginTop: -14,
                    transform: `rotate(${i * 45}deg)`,
                    background: `${accentColor}cc`,
                    borderRadius: 2,
                  }}
                />
              ))}
              <span
                className="relative z-10 text-white font-bold"
                style={{ fontSize: 18 }}
              >
                {sealSymbol}
              </span>
            </div>

            {/* Crack lines */}
            {phase === "cracking" && (
              <svg
                className="absolute -inset-4 pointer-events-none"
                width="88"
                height="88"
                viewBox="0 0 88 88"
              >
                <path d="M44 44 L28 15 M44 44 L65 20 M44 44 L70 55 M44 44 L30 72" stroke="#fff" strokeWidth="1.5" opacity="0.7" />
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Tap hint */}
      <div
        className="mt-10 flex flex-col items-center transition-opacity duration-500"
        style={{ opacity: phase === "idle" ? 1 : 0 }}
      >
        <span className="text-xs animate-pulse" style={{ color: accentColor }}>
          ✦ Tap the Seal to Open ✦
        </span>
      </div>
    </div>
  );
}
