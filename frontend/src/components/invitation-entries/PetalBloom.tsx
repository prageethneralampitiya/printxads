"use client";

import { useState } from "react";

interface PetalBloomProps {
  accentColor: string;
  goldColor: string;
  brideName: string;
  groomName: string;
  dateLabel: string;
  onReveal: () => void;
  bgFront: string;
}

const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

export function PetalBloom({
  accentColor,
  goldColor,
  brideName,
  groomName,
  dateLabel,
  onReveal,
  bgFront,
}: PetalBloomProps) {
  const [bloomed, setBloomed] = useState(false);
  const [revealed, setRevealed] = useState(false);

  function handleTap() {
    if (bloomed) return;
    setBloomed(true);
    setTimeout(() => {
      setRevealed(true);
      setTimeout(onReveal, 1000);
    }, 1400);
  }

  return (
    <div
      className="flex flex-col items-center justify-center w-full h-full cursor-pointer select-none relative"
      style={{ background: bgFront, minHeight: "100%" }}
      onClick={handleTap}
    >
      {/* Background mandala rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {[80, 130, 180].map((r, i) => (
          <div
            key={i}
            className="absolute rounded-full border"
            style={{
              width: r * 2,
              height: r * 2,
              borderColor: `${goldColor}${bloomed ? "55" : "22"}`,
              transition: `border-color 0.8s ease ${i * 0.2}s`,
            }}
          />
        ))}
      </div>

      {/* Flower */}
      <div className="relative" style={{ width: 200, height: 200 }}>
        {/* Petals */}
        {PETALS.map((angle, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-1/2 transition-all"
            style={{
              width: 60,
              height: 90,
              marginLeft: -30,
              marginTop: -90,
              transformOrigin: "50% 100%",
              transform: `rotate(${angle}deg) ${bloomed ? "translateY(-18px) scaleY(1.15)" : "translateY(0) scaleY(1)"}`,
              transition: `transform 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 0.07}s`,
            }}
          >
            <div
              className="w-full h-full rounded-full"
              style={{
                background: `radial-gradient(ellipse at 50% 20%, ${accentColor}ee 0%, ${accentColor}66 60%, transparent 100%)`,
                opacity: bloomed ? 0.95 : 0.6,
                transition: `opacity 0.8s ease ${i * 0.07}s`,
              }}
            />
          </div>
        ))}

        {/* Inner petals (smaller, offset 22.5 deg) */}
        {PETALS.map((angle, i) => (
          <div
            key={`inner-${i}`}
            className="absolute left-1/2 top-1/2 transition-all"
            style={{
              width: 36,
              height: 55,
              marginLeft: -18,
              marginTop: -55,
              transformOrigin: "50% 100%",
              transform: `rotate(${angle + 22.5}deg) ${bloomed ? "translateY(-8px) scaleY(1.1)" : "translateY(0)"}`,
              transition: `transform 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 0.07 + 0.1}s`,
            }}
          >
            <div
              className="w-full h-full rounded-full"
              style={{
                background: `radial-gradient(ellipse at 50% 20%, ${goldColor}cc 0%, ${goldColor}55 70%, transparent 100%)`,
                opacity: bloomed ? 0.9 : 0.4,
                transition: `opacity 0.8s ease ${i * 0.07 + 0.1}s`,
              }}
            />
          </div>
        ))}

        {/* Center circle */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full flex flex-col items-center justify-center shadow-lg transition-all duration-700"
          style={{
            width: bloomed ? 72 : 64,
            height: bloomed ? 72 : 64,
            background: `radial-gradient(circle, ${goldColor} 0%, ${goldColor}cc 100%)`,
          }}
        >
          <span className="text-white text-[11px] font-bold leading-tight text-center px-1">
            {revealed ? "✦" : brideName.charAt(0) + "&" + groomName.charAt(0)}
          </span>
        </div>
      </div>

      {/* Names reveal */}
      <div
        className="mt-6 flex flex-col items-center transition-all duration-700"
        style={{ opacity: bloomed ? 1 : 0, transform: bloomed ? "translateY(0)" : "translateY(8px)" }}
      >
        <p className="font-serif text-lg font-bold" style={{ color: accentColor }}>
          {brideName} & {groomName}
        </p>
        <p className="text-[9px] uppercase tracking-[3px] mt-1" style={{ color: goldColor }}>
          {dateLabel}
        </p>
      </div>

      {/* Tap prompt */}
      <div
        className="absolute bottom-10 flex flex-col items-center transition-opacity duration-500"
        style={{ opacity: bloomed ? 0 : 1 }}
      >
        <div className="animate-bounce text-2xl" style={{ color: accentColor }}>❀</div>
        <p className="text-[10px] uppercase tracking-[3px] mt-1" style={{ color: goldColor }}>
          Tap to Bloom
        </p>
      </div>
    </div>
  );
}
