"use client";

import { useEffect, useRef, useState } from "react";

interface ScrollCinematicProps {
  accentColor: string;
  goldColor: string;
  brideName: string;
  groomName: string;
  dateLabel: string;
  greeting?: string;
  onReveal: () => void;
  bgFront: string;
}

const FRAMES = [
  "frame-1",
  "frame-2",
  "frame-3",
  "frame-4",
];

export function ScrollCinematic({
  accentColor,
  goldColor,
  brideName,
  groomName,
  dateLabel,
  greeting = "A new chapter begins…",
  onReveal,
  bgFront,
}: ScrollCinematicProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(0);
  const [triggered, setTriggered] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function onScroll() {
      if (!el) return;
      const { scrollTop, scrollHeight, clientHeight } = el;
      const progress = scrollTop / (scrollHeight - clientHeight);
      const f = Math.min(FRAMES.length - 1, Math.floor(progress * FRAMES.length));
      setFrame(f);
      if (progress >= 0.95 && !triggered) {
        setTriggered(true);
        setTimeout(onReveal, 600);
      }
    }

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [triggered, onReveal]);

  const frameContents = [
    // Frame 0 — dark fade-in with shimmer
    <div key="f0" className="flex flex-col items-center justify-center h-full gap-3 text-center px-6">
      <div
        className="text-2xl animate-pulse"
        style={{ color: goldColor }}
      >
        ✦
      </div>
      <p className="text-xs uppercase tracking-[4px]" style={{ color: goldColor }}>
        {greeting}
      </p>
    </div>,

    // Frame 1 — bride name
    <div key="f1" className="flex flex-col items-center justify-center h-full gap-2 text-center px-6">
      <p className="text-[9px] uppercase tracking-[3px]" style={{ color: `${goldColor}99` }}>
        She said yes
      </p>
      <p className="font-serif text-3xl font-bold" style={{ color: accentColor }}>
        {brideName}
      </p>
      <div className="h-px w-12 mt-1" style={{ background: goldColor, opacity: 0.5 }} />
    </div>,

    // Frame 2 — groom name
    <div key="f2" className="flex flex-col items-center justify-center h-full gap-2 text-center px-6">
      <p className="text-[9px] uppercase tracking-[3px]" style={{ color: `${goldColor}99` }}>
        He found her
      </p>
      <p className="font-serif text-3xl font-bold" style={{ color: accentColor }}>
        {groomName}
      </p>
      <div className="h-px w-12 mt-1" style={{ background: goldColor, opacity: 0.5 }} />
    </div>,

    // Frame 3 — together
    <div key="f3" className="flex flex-col items-center justify-center h-full gap-3 text-center px-6">
      <p className="font-serif text-2xl font-bold" style={{ color: accentColor }}>
        {brideName}
      </p>
      <span className="text-xl" style={{ color: goldColor }}>♥</span>
      <p className="font-serif text-2xl font-bold" style={{ color: accentColor }}>
        {groomName}
      </p>
      <p className="text-[9px] uppercase tracking-[3px] mt-2" style={{ color: goldColor }}>
        {dateLabel}
      </p>
      <p className="text-[9px] uppercase tracking-[2px] mt-1 animate-pulse" style={{ color: `${accentColor}99` }}>
        ↓ Scroll to open
      </p>
    </div>,
  ];

  return (
    <div
      ref={containerRef}
      className="w-full overflow-y-auto"
      style={{ height: "100%", minHeight: "100%", background: bgFront }}
    >
      {/* Each frame is a full viewport height */}
      {FRAMES.map((_, i) => (
        <div
          key={i}
          className="relative flex flex-col items-center justify-center transition-all duration-700"
          style={{
            minHeight: "100%",
            opacity: frame === i ? 1 : frame > i ? 0.3 : 0.6,
            background:
              i === 0
                ? bgFront
                : i === FRAMES.length - 1
                ? `linear-gradient(180deg, ${bgFront} 0%, ${accentColor}11 100%)`
                : bgFront,
          }}
        >
          {/* Scroll indicator */}
          {i < FRAMES.length - 1 && (
            <div
              className="absolute bottom-6 left-1/2 -translate-x-1/2 animate-bounce text-xs"
              style={{ color: `${goldColor}88` }}
            >
              ↓
            </div>
          )}
          {frameContents[i]}
        </div>
      ))}
    </div>
  );
}
