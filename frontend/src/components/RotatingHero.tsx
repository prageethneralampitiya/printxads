"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";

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

  const rawCurrent = slides[displayIndex] ?? slides[0]!;
  const [lang] = useLang();
  const heroCopy = UI_COPY[lang].hero;
  const tr = lang === "en" ? undefined : heroCopy.slides[rawCurrent.id];
  const heroEyebrow = (lang !== "en" && heroCopy.eyebrow) || config.heroEyebrow;
  const current = tr
    ? {
        ...rawCurrent,
        tabLabel: tr.tabLabel,
        title: tr.title,
        category: tr.category,
        tagline: tr.tagline,
        description: tr.description,
        primaryCtaLabel: rawCurrent.primaryCtaLabel ? tr.primaryCta : "",
        secondaryCtaLabel: rawCurrent.secondaryCtaLabel ? tr.secondaryCta : "",
        specs: tr.specs ?? rawCurrent.specs,
      }
    : rawCurrent;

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
      className="relative overflow-hidden border-b border-white/10 text-white transition-all duration-700 lg:flex lg:min-h-[calc(100svh-3.5rem)] lg:flex-col lg:justify-center"
      style={{ background: current.radialBg }}
      aria-label="Print X Studio Presentation"
    >
      {/* Curved circular accent overlay matching the Circular Slider */}
      <div
        className="pointer-events-none absolute -top-[20%] -right-[10%] h-[140%] w-[58%] rounded-full blur-[90px] transition-all duration-700"
        style={{ background: current.orbColor }}
        aria-hidden="true"
      />

      {/* ==================== DEDICATED MOBILE HERO (< 1024px) ==================== */}
      <div className="relative z-10 px-5 py-6 lg:hidden">
        {/* Compact 4-Category Selector — all 4 pills fit cleanly with zero clipping */}
        <div className="grid grid-cols-4 gap-1 rounded-full border border-white/15 bg-black/30 p-1 backdrop-blur-md">
          {slides.map((s, idx) => {
            const active = idx === index;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => triggerSpin(idx)}
                className={`flex min-h-[38px] items-center justify-center truncate rounded-full px-1.5 text-[11px] font-semibold tracking-tight transition-all sm:px-3 sm:text-xs ${
                  active
                    ? "bg-white text-[#17152B] font-bold shadow-md"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
                aria-pressed={active}
              >
                <span className="truncate">
                  {(lang !== "en" && UI_COPY[lang].hero.slides[s.id]?.tabLabel) || s.tabLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Mobile Typography — locked heights so slides never jump */}
        <div className="mt-5">
          <p className="inline-flex min-h-[1rem] items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F5F3FF]/80">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: current.accentHex, boxShadow: `0 0 8px ${current.accentHex}` }}
              aria-hidden="true"
            />
            <span className="truncate">{current.category}</span>
          </p>

          <div className="mt-2 flex min-h-[4.75rem] items-center">
            <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-normal text-[#F5F3FF] line-clamp-2 sm:text-[38px]">
              {current.title}
            </h1>
          </div>

          <p className="mt-2 min-h-[2.625rem] text-[13px] leading-relaxed text-[#F5F3FF]/80 line-clamp-2 sm:text-sm">
            {current.description || current.tagline || "\u00A0"}
          </p>
        </div>

        {/* Mobile Visual Element below heading — fixed 260px height across all 4 slides */}
        <div className="mt-4 flex h-[260px] items-center justify-center">
          {current.id === "advertising" ? (
            /* E-Invitations: Floating Smartphone Mockup with Warm Gold Glow */
            <div className="relative flex h-full w-full items-center justify-center">
              <div
                className="pointer-events-none absolute h-48 w-48 rounded-full bg-amber-400/25 blur-2xl"
                aria-hidden="true"
              />
              <div className="animate-float-gentle relative h-[244px] w-[158px] rounded-[26px] border-2 border-amber-300/45 bg-[#12101a] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
                <div className="mx-auto mb-1.5 h-1 w-10 rounded-full bg-white/20" />
                <div className="relative h-[214px] w-full overflow-hidden rounded-[18px] bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={current.image || "/images/invite-craft.jpg"}
                    alt={current.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2.5 text-center">
                    <span className="inline-block rounded-full border border-amber-300/40 bg-amber-400/20 px-2 py-0.5 font-mono text-[8px] uppercase tracking-widest text-amber-200">
                      {heroCopy.liveMobileInvite}
                    </span>
                    <p className="mt-1 font-display text-[11px] font-bold text-white">
                      {heroCopy.personalLinkRsvp}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Printing / Tuition / Ticketing: Category-Specific Bright Card (same 244px height) */
            <div className="relative h-[244px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#17152B] shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.image || "/images/hero-main.jpg"}
                alt={current.title}
                className="h-full w-full object-cover brightness-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#17152B]/85 via-[#17152B]/30 to-transparent p-3.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white"
                  style={{ backgroundColor: "rgba(23, 21, 43, 0.8)", border: `1px solid ${current.accentHex}` }}
                >
                  {current.sealLabel}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Mobile CTAs (min 44px touch targets) */}
        {(current.primaryCtaLabel?.trim() || current.secondaryCtaLabel?.trim()) && (
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            {current.primaryCtaLabel?.trim() &&
              (current.primaryCtaHref?.startsWith("http") ? (
                <a
                  href={current.primaryCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F3FF] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[#17152B] shadow-md"
                >
                  {current.primaryCtaLabel} ↗
                </a>
              ) : (
                <Link
                  href={current.primaryCtaHref || "/print"}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F3FF] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[#17152B] shadow-md"
                >
                  {current.primaryCtaLabel} ↗
                </Link>
              ))}
            {current.secondaryCtaLabel?.trim() &&
              (current.secondaryCtaHref?.startsWith("http") ? (
                <a
                  href={current.secondaryCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#F5F3FF]/35 bg-black/25 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5F3FF]"
                >
                  {current.secondaryCtaLabel}
                </a>
              ) : (
                <Link
                  href={current.secondaryCtaHref || "/contact"}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#F5F3FF]/35 bg-black/25 px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5F3FF]"
                >
                  {current.secondaryCtaLabel}
                </Link>
              ))}
          </div>
        )}

        {/* Mobile Feature Cards — 1-column vertical list */}
        {current.specs.some(([label, val]) => label?.trim() || val?.trim()) && (
          <div className="mt-5 grid grid-cols-1 gap-2">
            {current.specs
              .filter(([label, val]) => label?.trim() || val?.trim())
              .map(([label, val], idx) => (
                <div
                  key={label + idx}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-white/10 bg-black/25 px-4 py-2.5 text-center backdrop-blur-sm"
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F5F3FF]/60">
                    {label}
                  </span>
                  <span className="text-[13px] font-bold text-[#F5F3FF]">
                    {val}
                  </span>
                </div>
              ))}
          </div>
        )}

        {/* Mobile Slide Indicator */}
        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => triggerSpin(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === index ? "w-8 bg-white" : "w-2 bg-white/30"
                  }`}
                aria-label={`Slide ${idx + 1}: ${s.title}`}
              />
            ))}
          </div>
          <span className="font-mono text-[10px] text-white/60">
            0{index + 1} / 0{slides.length}
          </span>
        </div>
      </div>

      {/* ==================== DESKTOP EDITORIAL HERO (>= 1024px) ==================== */}
      <div className="container-x relative z-10 hidden lg:block py-14 2xl:py-16">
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
                  className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] tracking-wider transition-all duration-200 sm:px-4 sm:text-xs ${active
                    ? "bg-white text-[#161618] font-bold shadow-md"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                    }`}
                  aria-pressed={active}
                >
                  {(lang !== "en" && UI_COPY[lang].hero.slides[s.id]?.tabLabel) || s.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero Grid — balanced 1.05 : 0.95 split giving right visual slightly more width */}
        <div className="mt-5 grid items-center gap-8 sm:mt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 2xl:gap-16">
          {/* Left Column: 3D 90-degree Rotating Headline */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F5F3FF]/60 sm:text-[11px] sm:tracking-[0.26em]">
              {heroEyebrow}
            </p>

            {/* 3D 90-Degree Flipping Title — 82-86px max, weight 800, tight gap */}
            <div
              className="mt-2.5 flex min-h-[4.75rem] items-center overflow-visible py-1 sm:mt-3 sm:min-h-[6.25rem] md:min-h-[7.5rem] lg:min-h-[9rem]"
              style={{ perspective: "1000px" }}
            >
              <h1
                className="font-display text-[clamp(2.25rem,5.2vw,5.25rem)] font-extrabold leading-[1.02] tracking-tight text-[#F5F3FF] drop-shadow-[0_4px_24px_rgba(0,0,0,0.35)] line-clamp-2"
                style={{
                  fontWeight: 800,
                  letterSpacing: "-0.025em",
                  transformStyle: "preserve-3d",
                  transformOrigin: "center center -20px",
                  ...getSpinStyle(),
                }}
              >
                {current.title}
              </h1>
            </div>

            {/* Minimalist Signature Accent Bar */}
            <div className="mt-3 flex items-center gap-3" aria-hidden="true">
              <span className="h-[3px] w-12 rounded-full transition-colors duration-500" style={{ backgroundColor: current.accentHex }} />
              <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#F5F3FF]/65 sm:text-[11px]">
                {current.category}
              </span>
            </div>

            {current.description && (
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#F5F3FF]/80 sm:text-[15px] md:text-base">
                {current.description}
              </p>
            )}

            {/* CTAs — hidden automatically when label is cleared in Admin */}
            {(current.primaryCtaLabel?.trim() || current.secondaryCtaLabel?.trim()) && (
              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                {current.primaryCtaLabel?.trim() &&
                  (current.primaryCtaHref?.startsWith("http") ? (
                    <a
                      href={current.primaryCtaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F5F3FF] px-7 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#17152B] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-xl"
                    >
                      {current.primaryCtaLabel} ↗
                    </a>
                  ) : (
                    <Link
                      href={current.primaryCtaHref || "/print"}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F5F3FF] px-7 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#17152B] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-xl"
                    >
                      {current.primaryCtaLabel} ↗
                    </Link>
                  ))}
                {current.secondaryCtaLabel?.trim() &&
                  (current.secondaryCtaHref?.startsWith("http") ? (
                    <a
                      href={current.secondaryCtaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#F5F3FF]/35 bg-[#17152B]/30 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F3FF] backdrop-blur-sm transition-all hover:border-[#F5F3FF] hover:bg-white/10"
                    >
                      {current.secondaryCtaLabel}
                    </a>
                  ) : (
                    <Link
                      href={current.secondaryCtaHref || "/contact"}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#F5F3FF]/35 bg-[#17152B]/30 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F3FF] backdrop-blur-sm transition-all hover:border-[#F5F3FF] hover:bg-white/10"
                    >
                      {current.secondaryCtaLabel}
                    </Link>
                  ))}
              </div>
            )}

            {/* Specs Bar — aligned in 3 consistent columns */}
            {current.specs.some(([label, val]) => label?.trim() || val?.trim()) && (
              <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-white/15 pt-5">
                {current.specs
                  .filter(([label, val]) => label?.trim() || val?.trim())
                  .map(([label, val], idx) => (
                    <div key={label + idx}>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F5F3FF]/55 sm:text-[11px]">{label}</dt>
                      <dd className="mt-1 text-sm font-bold text-[#F5F3FF] sm:text-base">{val}</dd>
                    </div>
                  ))}
              </dl>
            )}
          </div>

          {/* Right Column: Bright, Vibrant Print Photography Showcase (Desktop only) */}
          <div className="hidden lg:flex lg:justify-end">
            <div className="relative flex h-[380px] w-full max-w-lg flex-col justify-end overflow-hidden rounded-2xl border border-white/20 bg-[#17152B] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.45)] xl:h-[420px] 2xl:max-w-xl 2xl:h-[450px]">
              {/* Crossfading bright print photography */}
              {slides.map((s, idx) => {
                const isShown = idx === displayIndex;
                return (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={s.id + s.image}
                    src={s.image || "/images/hero-main.jpg"}
                    alt={s.title}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover brightness-105 contrast-105 transition-all duration-700"
                    style={{
                      opacity: isShown ? 1 : 0,
                      transform: isShown ? "scale(1.01)" : "scale(1.06)",
                    }}
                  />
                );
              })}

              {/* Subtle bottom gradient only so the photo stays bright and colourful */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#17152B]/90 via-[#17152B]/45 to-transparent"
                aria-hidden="true"
              />

              <div className="relative z-10 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-md"
                    style={{ backgroundColor: "rgba(23, 21, 43, 0.75)", border: `1px solid ${current.accentHex}` }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: current.accentHex }} />
                    {current.sealLabel}
                  </span>
                  {current.tagline && (
                    <p className="mt-2 line-clamp-2 font-display text-sm font-bold text-[#F5F3FF] drop-shadow sm:text-base">
                      {current.tagline}
                    </p>
                  )}
                  <p className="mt-0.5 font-mono text-[11px] text-[#F5F3FF]/75">
                    PRINT X ADS.LK · Sri Lanka
                  </p>
                </div>
              </div>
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
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === index ? "w-10 bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]" : "w-2.5 bg-white/25 hover:bg-white/50"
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
