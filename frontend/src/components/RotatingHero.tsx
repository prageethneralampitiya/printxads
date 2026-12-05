"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useHomeConfig } from "@/lib/home-config";

type SpinPhase = "idle" | "spinning-out" | "preparing-in" | "spinning-in";

export function RotatingHero() {
  const config = useHomeConfig();
  const slides = config.heroSlides;

  const [index, setIndex] = useState(0);
  const [displayIndex, setDisplayIndex] = useState(0);
  const [spinPhase, setSpinPhase] = useState<SpinPhase>("idle");

  const indexRef = useRef(0);
  const isSpinningRef = useRef(false);
  const timerRefs = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timerRefs.current.forEach((t) => clearTimeout(t));
    timerRefs.current = [];
  };

  const triggerSpin = useCallback(
    (nextIdx: number) => {
      const target = ((nextIdx % slides.length) + slides.length) % slides.length;
      if (target === indexRef.current || isSpinningRef.current) return;

      isSpinningRef.current = true;
      indexRef.current = target;
      setIndex(target);
      setSpinPhase("spinning-out");

      const t1 = setTimeout(() => {
        setDisplayIndex(target);
        setSpinPhase("preparing-in");

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setSpinPhase("spinning-in");
            const t2 = setTimeout(() => {
              setSpinPhase("idle");
              isSpinningRef.current = false;
            }, 380);
            timerRefs.current.push(t2);
          });
        });
      }, 260);
      timerRefs.current.push(t1);
    },
    [slides.length],
  );

  // Continuous, reliable auto-rotation at configured speed (default 2600ms)
  useEffect(() => {
    const intervalMs = Math.max(1500, Math.min(8000, config.heroIntervalMs || 2600));
    const id = setInterval(() => {
      const next = (indexRef.current + 1) % slides.length;
      triggerSpin(next);
    }, intervalMs);

    return () => {
      clearInterval(id);
      clearTimers();
    };
  }, [config.heroIntervalMs, slides.length, triggerSpin]);

  const current = slides[displayIndex] ?? slides[0]!;

  const getSpinStyle = () => {
    if (spinPhase === "spinning-out") {
      return {
        transform: "rotateX(-90deg) translateY(-10px)",
        opacity: 0,
        filter: "blur(2px)",
        transition: "transform 260ms cubic-bezier(0.4, 0, 0.2, 1), opacity 260ms ease, filter 260ms ease",
      };
    }
    if (spinPhase === "preparing-in") {
      return {
        transform: "rotateX(90deg) translateY(10px)",
        opacity: 0,
        filter: "blur(2px)",
        transition: "none",
      };
    }
    if (spinPhase === "spinning-in") {
      return {
        transform: "rotateX(0deg) translateY(0px)",
        opacity: 1,
        filter: "blur(0px)",
        transition: "transform 380ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms ease, filter 380ms ease",
      };
    }
    return {
      transform: "rotateX(0deg) translateY(0px)",
      opacity: 1,
      filter: "blur(0px)",
      transition: "none",
    };
  };

  return (
    <section
      className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-hidden border-b border-white/10 text-white transition-all duration-700"
      style={{ background: current.radialBg }}
      aria-label="Print X Studio Presentation"
    >
      {/* Curved circular accent overlay matching the Circular Slider */}
      <div
        className="pointer-events-none absolute -top-[20%] -right-[10%] h-[140%] w-[58%] rounded-full transition-all duration-700"
        style={{ background: current.orbColor }}
        aria-hidden="true"
      />

      <div className="container-x relative z-10 py-8 sm:py-12 lg:py-14 2xl:py-16">
        {/* Top Service Navigation Pill Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 sm:pb-6">
          <p className="inline-flex min-h-[1.25rem] items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/90 sm:text-xs sm:tracking-[0.22em]">
            <span
              className="h-2 w-2 shrink-0 rounded-full transition-colors duration-500"
              style={{ backgroundColor: current.accentHex, boxShadow: `0 0 12px ${current.accentHex}` }}
              aria-hidden="true"
            />
            <span className="truncate">{current.category}</span>
          </p>

          {/* Interactive Navigation Tabs */}
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-black/30 p-1 backdrop-blur-md">
            {slides.map((s, idx) => {
              const active = idx === index;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => triggerSpin(idx)}
                  className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] tracking-wider transition-all duration-200 sm:px-4 sm:text-xs ${
                    active
                      ? "bg-white text-[#161618] font-bold shadow-md"
                      : "text-white/70 hover:text-white hover:bg-white/10"
                  }`}
                  aria-pressed={active}
                >
                  {s.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero Grid */}
        <div className="mt-6 grid items-center gap-8 sm:mt-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 2xl:gap-20">
          {/* Left Column: 3D 90-degree Rotating Headline */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/55 sm:text-[11px] sm:tracking-[0.28em]">
              {config.heroEyebrow}
            </p>

            {/* 3D 90-Degree Flipping Title — fixed min-height prevents mobile vertical jumping */}
            <div
              className="mt-3 flex min-h-[5.5rem] items-center overflow-visible py-1 sm:mt-4 sm:min-h-[7.25rem] md:min-h-[8.5rem] lg:min-h-[10.5rem]"
              style={{ perspective: "1000px" }}
            >
              <h1
                className="font-display text-[clamp(2.25rem,8vw,5.625rem)] font-black leading-[1.02] tracking-tight text-white drop-shadow-[0_4px_32px_rgba(0,0,0,0.5)] line-clamp-2"
                style={{
                  fontWeight: 900,
                  letterSpacing: "-0.02em",
                  transformStyle: "preserve-3d",
                  transformOrigin: "center center -20px",
                  ...getSpinStyle(),
                }}
              >
                {current.title}
              </h1>
            </div>

            {/* Minimalist Signature Accent Bar */}
            <div className="mt-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-[3px] w-16 rounded-full transition-colors duration-500" style={{ backgroundColor: current.accentHex }} />
              <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/55">
                {current.category}
              </span>
            </div>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
              {current.description}
            </p>

            {/* CTAs — hidden automatically when label is cleared in Admin */}
            {(current.primaryCtaLabel?.trim() || current.secondaryCtaLabel?.trim()) && (
              <div className="mt-8 flex flex-wrap items-center gap-4">
                {current.primaryCtaLabel?.trim() && (
                  <Link
                    href={current.primaryCtaHref || "/"}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-[#161618] shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    {current.primaryCtaLabel} →
                  </Link>
                )}
                {current.secondaryCtaLabel?.trim() && (
                  <Link
                    href={current.secondaryCtaHref || "/"}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/40 bg-transparent px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-sm transition-all hover:border-white hover:bg-white/10"
                  >
                    {current.secondaryCtaLabel}
                  </Link>
                )}
              </div>
            )}

            {/* Specs Bar — only renders filled specs */}
            {current.specs.some(([label, val]) => label?.trim() || val?.trim()) && (
              <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
                {current.specs
                  .filter(([label, val]) => label?.trim() || val?.trim())
                  .map(([label, val], idx) => (
                    <div key={label + idx}>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">{label}</dt>
                      <dd className="mt-1.5 text-sm font-bold text-white">{val}</dd>
                    </div>
                  ))}
              </dl>
            )}
          </div>

          {/* Right Column: Circular Glass Seal Card (Desktop only) */}
          <div className="hidden lg:flex lg:justify-end">
            <div className="glass-panel relative flex h-[300px] w-full max-w-md flex-col items-center justify-center overflow-hidden rounded-2xl p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:h-[360px] md:p-10 2xl:max-w-lg 2xl:h-[400px]">
              {/* Crossfading background image for each slide */}
              {slides.map((s, idx) => {
                const isShown = idx === displayIndex;
                return (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={s.id + s.image}
                    src={s.image || "/images/hero-main.jpg"}
                    alt={s.title}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-700"
                    style={{
                      opacity: isShown ? 0.52 : 0,
                      transform: isShown ? "scale(1.02)" : "scale(1.1)",
                    }}
                  />
                );
              })}

              {/* Rich tinted + dark vignette overlay so text and seal ring pop cleanly */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35"
                aria-hidden="true"
              />

              <div className="relative z-10 mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-black/25 backdrop-blur-sm sm:h-48 sm:w-48">
                <div
                  className="absolute inset-0 rounded-full border-2 transition-colors duration-500"
                  style={{ borderColor: current.accentHex, boxShadow: `0 0 32px ${current.orbColor}` }}
                />
                <div className="absolute inset-4 rounded-full border border-white/30" />

                <div className="relative z-10 flex flex-col items-center">
                  <span className="font-display text-4xl font-bold tracking-widest text-white drop-shadow">
                    {current.sealLabel}
                  </span>
                  <span className="mt-1 font-mono text-[10px] tracking-[0.3em] text-white/80 uppercase">
                    PRINT X
                  </span>
                </div>
              </div>

              <p className="relative z-10 mt-6 font-display text-lg font-semibold text-white drop-shadow">
                {current.tagline}
              </p>
              <p className="relative z-10 mt-1 font-mono text-xs text-white/70">
                Print X · Colombo · Sri Lanka
              </p>
            </div>
          </div>
        </div>

        {/* Carousel Indicator Line */}
        <div className="mt-12 flex items-center justify-between border-t border-white/10 pt-6">
          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => triggerSpin(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === index ? "w-10 bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]" : "w-2.5 bg-white/25 hover:bg-white/50"
                }`}
                aria-label={`Slide ${idx + 1}: ${s.title}`}
              />
            ))}
          </div>
          <span className="font-mono text-xs text-white/55">
            0{index + 1} / 0{slides.length}
          </span>
        </div>
      </div>
    </section>
  );
}
