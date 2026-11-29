"use client";

import { useEffect, useState } from "react";

interface TypewriterRevealProps {
  accentColor: string;
  goldColor: string;
  brideName: string;
  groomName: string;
  dateLabel: string;
  greeting?: string;
  onReveal: () => void;
  bgFront: string;
}

function useTypewriter(text: string, speed = 60, startDelay = 0, active = false) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active) return;
    setDisplayed("");
    setDone(false);
    let idx = 0;
    const timeout = setTimeout(() => {
      const id = setInterval(() => {
        idx++;
        setDisplayed(text.slice(0, idx));
        if (idx >= text.length) {
          clearInterval(id);
          setDone(true);
        }
      }, speed);
      return () => clearInterval(id);
    }, startDelay);
    return () => clearTimeout(timeout);
  }, [text, speed, startDelay, active]);

  return { displayed, done };
}

export function TypewriterReveal({
  accentColor,
  goldColor,
  brideName,
  groomName,
  dateLabel,
  greeting = "Together with our families,",
  onReveal,
  bgFront,
}: TypewriterRevealProps) {
  const [started, setStarted] = useState(false);
  const [phase, setPhase] = useState(0); // 0=idle, 1=line1, 2=line2, 3=line3, 4=done

  const line1 = useTypewriter(greeting, 55, 0, phase >= 1);
  const line2 = useTypewriter(`${brideName}  &  ${groomName}`, 70, 0, phase >= 2);
  const line3 = useTypewriter(dateLabel, 80, 0, phase >= 3);

  // Chain phases
  useEffect(() => {
    if (!started) return;
    setPhase(1);
  }, [started]);

  useEffect(() => {
    if (line1.done && phase === 1) setTimeout(() => setPhase(2), 300);
  }, [line1.done, phase]);

  useEffect(() => {
    if (line2.done && phase === 2) setTimeout(() => setPhase(3), 300);
  }, [line2.done, phase]);

  useEffect(() => {
    if (line3.done && phase === 3) {
      setPhase(4);
      setTimeout(onReveal, 1200);
    }
  }, [line3.done, phase, onReveal]);

  function handleStart() {
    if (started) return;
    setStarted(true);
  }

  return (
    <div
      className="flex flex-col items-center justify-center w-full h-full select-none"
      style={{ background: bgFront, minHeight: "100%" }}
    >
      {/* Decorative lines */}
      <div className="mb-8 flex flex-col items-center gap-1">
        <div className="h-px w-16 opacity-40" style={{ background: goldColor }} />
        <span className="text-xs" style={{ color: goldColor }}>✦</span>
        <div className="h-px w-16 opacity-40" style={{ background: goldColor }} />
      </div>

      {/* Typewriter area */}
      <div className="flex flex-col items-center gap-4 min-h-[120px] justify-center px-6 text-center">
        {phase >= 1 && (
          <p
            className="text-xs tracking-[2px] leading-relaxed"
            style={{ color: `${accentColor}bb` }}
          >
            {line1.displayed}
            {phase === 1 && <span className="animate-pulse ml-0.5" style={{ color: accentColor }}>|</span>}
          </p>
        )}

        {phase >= 2 && (
          <p
            className="font-serif text-2xl font-bold tracking-wide"
            style={{ color: accentColor }}
          >
            {line2.displayed}
            {phase === 2 && <span className="animate-pulse ml-0.5" style={{ color: accentColor }}>|</span>}
          </p>
        )}

        {phase >= 3 && (
          <p
            className="text-sm uppercase tracking-[4px]"
            style={{ color: goldColor }}
          >
            {line3.displayed}
            {phase === 3 && <span className="animate-pulse ml-0.5" style={{ color: goldColor }}>|</span>}
          </p>
        )}

        {phase === 4 && (
          <div
            className="mt-2 animate-bounce text-lg"
            style={{ color: accentColor }}
          >
            ♥
          </div>
        )}
      </div>

      {/* Decorative lines bottom */}
      <div className="mt-8 flex flex-col items-center gap-1">
        <div className="h-px w-16 opacity-40" style={{ background: goldColor }} />
        <span className="text-xs" style={{ color: goldColor }}>✦</span>
        <div className="h-px w-16 opacity-40" style={{ background: goldColor }} />
      </div>

      {/* Start button */}
      {!started && (
        <button
          type="button"
          onClick={handleStart}
          className="mt-8 px-6 py-2.5 rounded-full text-[10px] uppercase tracking-[3px] font-bold transition-all duration-300 hover:scale-105 active:scale-95"
          style={{
            background: accentColor,
            color: "#fff",
            boxShadow: `0 4px 20px ${accentColor}55`,
          }}
        >
          ▶ Begin Invitation
        </button>
      )}
    </div>
  );
}
