"use client";

import { useState } from "react";

interface EnvelopeRevealProps {
  accentColor: string;
  goldColor: string;
  brideName: string;
  groomName: string;
  dateLabel: string;
  onReveal: () => void;
  bgFront: string;
}

export function EnvelopeReveal({
  accentColor,
  goldColor,
  brideName,
  groomName,
  dateLabel,
  onReveal,
  bgFront,
}: EnvelopeRevealProps) {
  const [phase, setPhase] = useState<"idle" | "opening" | "open">("idle");

  function handleTap() {
    if (phase !== "idle") return;
    setPhase("opening");
    setTimeout(() => {
      setPhase("open");
      setTimeout(onReveal, 900);
    }, 1200);
  }

  return (
    <div
      className="flex flex-col items-center justify-center w-full h-full cursor-pointer select-none"
      style={{ background: bgFront, minHeight: "100%" }}
      onClick={handleTap}
    >
      {/* Floating hearts */}
      {phase === "open" && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {[...Array(8)].map((_, i) => (
            <span
              key={i}
              className="absolute text-lg animate-bounce"
              style={{
                left: `${10 + i * 11}%`,
                top: `${20 + (i % 3) * 15}%`,
                animationDelay: `${i * 0.15}s`,
                color: accentColor,
                opacity: 0.7,
              }}
            >
              ♥
            </span>
          ))}
        </div>
      )}

      {/* Envelope */}
      <div className="relative flex flex-col items-center" style={{ perspective: "600px" }}>
        {/* Envelope body */}
        <div
          className="relative overflow-hidden rounded-lg shadow-2xl transition-all duration-700"
          style={{
            width: 220,
            height: 160,
            background: "#fff",
            border: `2px solid ${goldColor}`,
            transform: phase === "open" ? "scale(1.08)" : "scale(1)",
          }}
        >
          {/* Envelope flap */}
          <div
            className="absolute top-0 left-0 w-full transition-all duration-1200"
            style={{
              height: 80,
              background: `linear-gradient(135deg, ${bgFront} 0%, ${goldColor}22 100%)`,
              borderBottom: `1px solid ${goldColor}66`,
              transformOrigin: "top center",
              transform:
                phase === "opening" || phase === "open"
                  ? "rotateX(-170deg)"
                  : "rotateX(0deg)",
              transformStyle: "preserve-3d",
              zIndex: 10,
              transitionDuration: "1.1s",
            }}
          >
            {/* Flap V-shape */}
            <svg viewBox="0 0 220 80" className="w-full h-full absolute inset-0">
              <path
                d="M0 0 L110 70 L220 0 Z"
                fill={bgFront}
                stroke={goldColor}
                strokeWidth="1.5"
              />
              {/* Wax seal */}
              <circle cx="110" cy="40" r="16" fill={accentColor} />
              <text
                x="110"
                y="46"
                textAnchor="middle"
                fill="#fff"
                fontSize="12"
                fontWeight="bold"
                fontFamily="serif"
              >
                ♥
              </text>
            </svg>
          </div>

          {/* Envelope bottom chevrons */}
          <svg viewBox="0 0 220 160" className="absolute inset-0 w-full h-full">
            <path d="M0 160 L110 85 L220 160 Z" fill={`${goldColor}18`} stroke={goldColor} strokeWidth="1" />
            <path d="M0 0 L110 75 L220 0" fill={`${goldColor}11`} stroke="none" />
          </svg>

          {/* Card inside envelope - visible when open */}
          <div
            className="absolute inset-x-4 transition-all duration-700 flex flex-col items-center justify-center"
            style={{
              top: phase === "open" ? "5%" : "60%",
              opacity: phase === "open" ? 1 : 0,
              transitionDelay: "0.5s",
            }}
          >
            <p
              className="text-[9px] uppercase tracking-[3px] mb-1"
              style={{ color: goldColor }}
            >
              You Are Invited
            </p>
            <p
              className="font-serif text-sm font-bold text-center leading-tight"
              style={{ color: accentColor }}
            >
              {brideName} & {groomName}
            </p>
            <p className="text-[8px] mt-1 text-zinc-500 tracking-widest">{dateLabel}</p>
          </div>
        </div>

        {/* Tap prompt */}
        <div
          className="mt-8 transition-all duration-500"
          style={{ opacity: phase === "idle" ? 1 : 0 }}
        >
          <div
            className="flex flex-col items-center gap-1 animate-pulse"
          >
            <span className="text-2xl">✉</span>
            <p
              className="text-[10px] uppercase tracking-[3px] font-semibold"
              style={{ color: goldColor }}
            >
              Tap to Open
            </p>
          </div>
        </div>
      </div>

      <p
        className="mt-6 text-[9px] uppercase tracking-[2px]"
        style={{ color: `${accentColor}99` }}
      >
        {brideName} & {groomName} · {dateLabel}
      </p>
    </div>
  );
}
