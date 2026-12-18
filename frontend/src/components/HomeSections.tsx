"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Placeholder } from "@/components/Placeholder";
import { Reveal } from "@/components/Reveal";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";
import { useCustomProducts } from "@/lib/products-store";

const STEP_VISUALS = [
  {
    bg: "linear-gradient(145deg, #8b7bff 0%, #5b46f6 55%, #3725b3 100%)",
    shadow: "rgba(91, 70, 246, 0.18)",
    border: "rgba(167, 153, 255, 0.3)",
    dot: "#a799ff",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-white stroke-[2]" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 3 7.5 12 12l9-4.5L12 3Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l9 4.5 9-4.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5 12 21l9-4.5" />
      </svg>
    ),
  },
  {
    bg: "linear-gradient(145deg, #60a5fa 0%, #0ea5e9 55%, #0369a1 100%)",
    shadow: "rgba(14, 165, 233, 0.18)",
    border: "rgba(125, 211, 252, 0.3)",
    dot: "#7dd3fc",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-white stroke-[2]" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0-4 4m4-4 4 4" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      </svg>
    ),
  },
  {
    bg: "linear-gradient(145deg, #34d399 0%, #10b981 55%, #047857 100%)",
    shadow: "rgba(16, 185, 129, 0.18)",
    border: "rgba(110, 231, 183, 0.3)",
    dot: "#6ee7b7",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-white stroke-[2]" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3a9 9 0 1 0 7.7 13.65L21 21l-4.35-1.3A9 9 0 0 0 12 3Z" />
      </svg>
    ),
  },
  {
    bg: "radial-gradient(circle at 28% 105%, #fdf497 0%, #fd5949 45%, #d6249f 78%, #6d28d9 100%)",
    shadow: "rgba(214, 36, 159, 0.18)",
    border: "rgba(244, 114, 182, 0.3)",
    dot: "#f472b6",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-white stroke-[2]" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 9V4h12v5" />
        <rect x="4" y="9" width="16" height="8" rx="2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 14h10v6H7z" />
      </svg>
    ),
  },
];

export function HomeSections({ afterEcosystem }: { afterEcosystem?: ReactNode } = {}) {
  const config = useHomeConfig();
  const products = useCustomProducts();
  const [lang] = useLang();
  const tr = UI_COPY[lang].sections;
  const prodTr = UI_COPY[lang].printShop.products;
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepHovered, setStepHovered] = useState(false);
  const [howTilt, setHowTilt] = useState({ x: 0, y: 0 });
  const [ecoMobileIdx, setEcoMobileIdx] = useState(0);
  const ecoTouchStartX = useRef<number | null>(null);
  const ecoPauseUntilRef = useRef(0);

  // Auto-advance mobile Ecosystem carousel one-by-one horizontally
  useEffect(() => {
    const total = config.ecosystemCards.length;
    if (total <= 1) return;
    const id = window.setInterval(() => {
      if (window.innerWidth < 640 && Date.now() > ecoPauseUntilRef.current) {
        setEcoMobileIdx((prev) => (prev + 1) % total);
      }
    }, 3600);
    return () => window.clearInterval(id);
  }, [config.ecosystemCards.length]);

  useEffect(() => {
    if (stepHovered || config.steps.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % config.steps.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [stepHovered, config.steps.length]);

  const handleHowPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setHowTilt({ x: nx, y: ny });
  }, []);

  const handleHowPointerLeave = useCallback(() => {
    setHowTilt({ x: 0, y: 0 });
    setStepHovered(false);
  }, []);

  // Show only live Print Shop products so every card links to a real product
  const formatStripItems = useMemo(() => {
    const formatImgById = new Map(config.formats.map((f) => [f.id.toLowerCase(), f.img]));
    return products.map((p) => {
      const tName = (lang !== "en" && prodTr[p.slug]?.name) || p.name;
      return {
        id: `prod-${p.slug}`,
        href: `/print/${p.slug}`,
        label: tName,
        img: p.customImage || p.images?.[0] || formatImgById.get(p.slug.toLowerCase()) || `/temp/${p.slug}.svg`,
      };
    });
  }, [products, config.formats, lang, prodTr]);

  const ecosystemEyebrow = (lang !== "en" && tr.ecosystemEyebrow) || config.ecosystemEyebrow;
  const ecosystemHeading = (lang !== "en" && tr.ecosystemHeading) || config.ecosystemHeading;
  const howHeading = (lang !== "en" && tr.howHeading) || config.howHeading;
  const howSubtitle = (lang !== "en" && tr.howSubtitle) || config.howSubtitle;
  const formatsEyebrow = (lang !== "en" && tr.formatsEyebrow) || config.formatsEyebrow;
  const formatsHeading = (lang !== "en" && tr.formatsHeading) || config.formatsHeading;

  return (
    <>
      {/* Four Core Platforms Showcase */}
      <section className="container-x py-14 sm:py-20 md:pt-32 md:pb-28" aria-labelledby="services-h">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col items-start">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a799ff] sm:text-xs sm:tracking-[0.22em]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#5b46f6] shadow-[0_0_10px_#5b46f6] sm:h-2 sm:w-2" />
              <span>{ecosystemEyebrow}</span>
            </p>
            <h2
              id="services-h"
              className="relative mt-9 inline-block max-w-full font-display text-[26px] font-extrabold leading-[1.15] tracking-tight text-white sm:mt-8 sm:text-3xl md:mt-2 md:text-4xl"
            >
              <span>{ecosystemHeading}</span>
              {/* 3D Designer sitting perched on top of the end letters ("nces.") — scaled cleanly on mobile & desktop */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/sitting-man-3d.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                draggable={false}
                className="pointer-events-none absolute -top-[48px] right-1 z-20 h-[86px] w-auto select-none drop-shadow-[0_10px_14px_rgba(0,0,0,0.65)] sm:-top-[64px] sm:h-[112px] md:-top-[82px] md:right-1 md:h-[142px] lg:-top-[92px] lg:right-2 lg:h-[160px]"
              />
            </h2>
          </div>
        </div>

        {/* Mobile (< sm): Smooth One-by-One Auto-Sliding Horizontal Carousel (no vertical stack, no scrollbar) */}
        {(() => {
          const resolvedCards = config.ecosystemCards.map((rawCard) => {
            const cTr =
              lang !== "en"
                ? tr.ecosystemCards[rawCard.id] ??
                  (rawCard.title.toLowerCase().includes("creative printing") ||
                  rawCard.title.toLowerCase().includes("personal gifts")
                    ? tr.ecosystemCards["eco-1796407952083"]
                    : undefined)
                : undefined;
            return cTr
              ? {
                  ...rawCard,
                  tag: cTr.tag,
                  title: cTr.title,
                  subtitle: cTr.subtitle,
                  text: cTr.text,
                  cta: rawCard.cta ? cTr.cta : "",
                }
              : rawCard;
          });
          const total = resolvedCards.length;
          const safeIdx = total > 0 ? ((ecoMobileIdx % total) + total) % total : 0;

          const goEco = (next: number) => {
            if (total === 0) return;
            ecoPauseUntilRef.current = Date.now() + 6000;
            setEcoMobileIdx(((next % total) + total) % total);
          };

          return (
            <>
              <div className="mt-6 sm:hidden">
                <div
                  className="overflow-hidden rounded-2xl"
                  onTouchStart={(e) => {
                    ecoTouchStartX.current = e.touches[0]?.clientX ?? null;
                    ecoPauseUntilRef.current = Date.now() + 6000;
                  }}
                  onTouchEnd={(e) => {
                    if (ecoTouchStartX.current === null) return;
                    const endX = e.changedTouches[0]?.clientX ?? ecoTouchStartX.current;
                    const dx = endX - ecoTouchStartX.current;
                    ecoTouchStartX.current = null;
                    if (Math.abs(dx) > 36) {
                      goEco(dx < 0 ? safeIdx + 1 : safeIdx - 1);
                    }
                  }}
                >
                  <div
                    className="flex transition-transform duration-500 ease-out"
                    style={{ transform: `translate3d(-${safeIdx * 100}%, 0, 0)` }}
                  >
                    {resolvedCards.map((s) => (
                      <div key={s.id} className="w-full shrink-0">
                        <div className="glass-panel flex flex-col overflow-hidden rounded-2xl border-white/12 bg-[#161522]/90">
                          <div className="relative overflow-hidden">
                            <Placeholder
                              src={s.img}
                              label={s.title}
                              className="aspect-[16/9] w-full border-0 border-b border-white/10"
                            />
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
                              style={{
                                background: "linear-gradient(to top, rgba(22, 21, 34, 0.92) 0%, transparent 100%)",
                              }}
                              aria-hidden="true"
                            />
                            <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full border border-white/15 bg-[#0e0d18]/80 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur-md">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: s.dot }} />
                              <span className="truncate">{s.tag}</span>
                            </span>
                          </div>
                          <div className="flex flex-col p-4">
                            <h3 className="font-display text-lg font-bold leading-snug text-white">
                              {s.title}
                            </h3>
                            {s.subtitle?.trim() && (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/65">
                                {s.subtitle}
                              </p>
                            )}
                            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-white/75">
                              {s.text}
                            </p>
                            {s.cta?.trim() && (
                              <Link
                                href={s.href}
                                className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full border border-[#a799ff]/30 bg-[#5b46f6]/20 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#c4b5fd] active:scale-95"
                              >
                                <span>{s.cta}</span>
                                <span aria-hidden="true">→</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clean Mobile Carousel Controls (Prev / Dots / Next) */}
                {total > 1 && (
                  <div className="mt-4 flex items-center justify-between px-1">
                    <button
                      type="button"
                      onClick={() => goEco(safeIdx - 1)}
                      aria-label="Previous service"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs text-white/85 active:scale-95"
                    >
                      ←
                    </button>
                    <div className="flex items-center gap-1.5">
                      {resolvedCards.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => goEco(idx)}
                          aria-label={`Show ${s.title}`}
                          className="h-2 rounded-full transition-all duration-300"
                          style={{
                            width: idx === safeIdx ? "24px" : "7px",
                            backgroundColor: idx === safeIdx ? "#a799ff" : "rgba(255,255,255,0.25)",
                          }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => goEco(safeIdx + 1)}
                      aria-label="Next service"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs text-white/85 active:scale-95"
                    >
                      →
                    </button>
                  </div>
                )}
              </div>

              {/* Tablet & Desktop (>= sm): Full Multi-Column Grid */}
              <div
                className={`mt-10 hidden sm:grid sm:grid-cols-2 sm:gap-5 md:grid-cols-3 ${
                  resolvedCards.length >= 5 ? "lg:grid-cols-5 lg:gap-4" : "sm:gap-6 lg:grid-cols-4"
                }`}
              >
                {resolvedCards.map((s, i) => (
                  <Reveal
                    key={s.id}
                    delay={i * 70}
                    className="glass-panel glow-card group flex w-full flex-col overflow-hidden rounded-2xl border-white/12 bg-[#161522]/90"
                  >
                    <div className="relative overflow-hidden">
                      <Placeholder
                        src={s.img}
                        label={s.title}
                        className="aspect-[16/10] w-full border-0 border-b border-white/10 transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
                        style={{
                          background: "linear-gradient(to top, rgba(22, 21, 34, 0.92) 0%, transparent 100%)",
                        }}
                        aria-hidden="true"
                      />
                      <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full border border-white/15 bg-[#0e0d18]/80 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: s.dot }} />
                        <span className="truncate">{s.tag}</span>
                      </span>
                      <span
                        className="pointer-events-none absolute -bottom-10 -right-10 h-28 w-28 rounded-full blur-2xl transition-opacity duration-500 opacity-40 group-hover:opacity-80"
                        style={{ backgroundColor: s.glow }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className={`flex flex-1 flex-col p-5 ${resolvedCards.length >= 5 ? "lg:p-4 xl:p-5" : "lg:p-6"}`}>
                      <h3 className="font-display text-lg font-bold leading-snug text-white lg:text-xl">
                        {s.title}
                      </h3>
                      {s.subtitle?.trim() && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/65">
                          {s.subtitle}
                        </p>
                      )}
                      <p className="mt-2.5 line-clamp-4 flex-1 text-xs leading-relaxed text-white/70">
                        {s.text}
                      </p>
                      {s.cta?.trim() && (
                        <Link
                          href={s.href}
                          className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full border border-[#a799ff]/25 bg-[#5b46f6]/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#c4b5fd] transition-colors group-hover:border-[#a799ff]/55 group-hover:bg-[#5b46f6] group-hover:text-white"
                        >
                          <span>{s.cta}</span>
                          <span className="transition-transform group-hover:translate-x-0.5">→</span>
                        </Link>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            </>
          );
        })()}
      </section>

      {afterEcosystem}

      {/* How It Works — 3D Tactile Studio Workflow matching Let's Connect */}
      <section
        onPointerMove={handleHowPointerMove}
        onPointerLeave={handleHowPointerLeave}
        className="relative overflow-hidden border-y border-white/10 bg-[#0f0e1a]"
        aria-labelledby="how-h"
      >
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle at 22% 42%, rgba(124, 92, 255, 0.16) 0%, rgba(56, 189, 248, 0.08) 32%, transparent 66%)",
          }}
        />
        <div className="container-x relative z-10 grid items-center gap-12 py-20 md:grid-cols-[1fr_1.45fr] md:py-28">
          {/* Left Column: Gradient Title + Background-Free 3D Designer */}
          <div className="flex flex-col items-center text-center md:sticky md:top-28 md:items-start md:self-start md:text-left">
            <h2
              id="how-h"
              className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
              style={{
                background: "linear-gradient(90deg, #a799ff 0%, #93c5fd 55%, #a5f3fc 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {howHeading}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">{howSubtitle}</p>

            {/* Background-Free 3D Designer Action Character Presenting the 4 Steps */}
            <div className="mt-6 flex flex-col items-center md:items-start" style={{ perspective: "900px" }}>
              <div
                className="animate-float-gentle relative w-64 transition-transform duration-200 ease-out sm:w-72 md:w-80"
                style={{
                  transform: `rotateX(${(-howTilt.y * 4).toFixed(2)}deg) rotateY(${(howTilt.x * 5).toFixed(2)}deg)`,
                }}
              >
                {/* Soft ambient violet/cyan studio glow behind the character */}
                <div
                  className="pointer-events-none absolute inset-6 rounded-full blur-3xl"
                  aria-hidden="true"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(124, 92, 255, 0.24) 0%, rgba(56, 189, 248, 0.1) 55%, transparent 75%)",
                  }}
                />
                {/* True transparent PNG cutout — zero background box */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/how-it-works-man-3d.png"
                  alt="3D PRINT X creative designer presenting the printing steps"
                  loading="lazy"
                  decoding="async"
                  className="relative z-10 h-auto w-full select-none object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.55)]"
                  draggable={false}
                />
              </div>
            </div>
          </div>

          {/* Right Column: 4 Tactile 3D Beveled Squircle Step Cards */}
          <ol className="relative space-y-4">
            {/* Subtle vertical connector line */}
            <div
              className="pointer-events-none absolute bottom-10 left-[2.6rem] top-10 hidden w-[2px] sm:block"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(167,153,255,0.45), rgba(125,211,252,0.4), rgba(110,231,183,0.4), rgba(244,114,182,0.45))",
              }}
              aria-hidden="true"
            />
            {config.steps.map((rawStep, i) => {
              const sTr = lang !== "en" ? tr.steps[rawStep.n] : undefined;
              const s = sTr ? { ...rawStep, t: sTr.t, d: sTr.d } : rawStep;
              const vis = STEP_VISUALS[i % STEP_VISUALS.length]!;
              const isActive = i === activeStepIdx;
              return (
                <Reveal
                  as="li"
                  key={s.n}
                  delay={i * 70}
                  className="relative"
                >
                  <div
                    onMouseEnter={() => {
                      setStepHovered(true);
                      setActiveStepIdx(i);
                    }}
                    onMouseLeave={() => setStepHovered(false)}
                    className={`group relative flex items-start gap-5 rounded-2xl border p-5 backdrop-blur-xl transition-all duration-300 sm:gap-6 sm:p-6 ${
                      isActive
                        ? "-translate-y-0.5 bg-white/[0.065]"
                        : "border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:bg-white/[0.055]"
                    }`}
                    style={{
                      borderColor: isActive ? vis.border : undefined,
                      boxShadow: isActive ? `0 10px 26px -12px ${vis.shadow}` : undefined,
                    }}
                  >
                    {/* Tactile 3D Glossy Squircle Icon Tile */}
                    <div className="relative shrink-0">
                      <div
                        className={`flex h-14 w-14 items-center justify-center rounded-[18px] transition-transform duration-300 sm:h-16 sm:w-16 sm:rounded-[20px] ${
                          isActive ? "scale-105 -translate-y-0.5" : "group-hover:scale-105 group-hover:-translate-y-0.5"
                        }`}
                        style={{
                          background: vis.bg,
                          boxShadow: `0 8px 16px ${vis.shadow}, inset 0 2px 3px rgba(255,255,255,0.45), inset 0 -4px 7px rgba(0,0,0,0.28)`,
                        }}
                      >
                        {vis.icon}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="font-display text-lg font-bold text-white">{s.t}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-white/70">{s.d}</p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Print & Pass Formats — Seamless Horizontal Auto-Scroll */}
      <section className="py-20 md:py-28 overflow-hidden" aria-labelledby="work-h">
        <div className="container-x flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#2dd4bf]">
              {formatsEyebrow}
            </p>
            <h2 id="work-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {formatsHeading}
            </h2>
          </div>
          <Link href="/print" className="text-xs font-semibold uppercase tracking-widest text-[#a799ff] hover:text-white">
            {tr.exploreAllProducts}
          </Link>
        </div>

        <div className="marquee-viewport marquee-mask mt-10 w-full overflow-hidden py-3">
          <div className="marquee-track gap-5 pr-5">
            {[...formatStripItems, ...formatStripItems, ...formatStripItems, ...formatStripItems].map((item, i) => (
              <Link
                key={`${item.id}-${i}`}
                href={item.href}
                aria-hidden={i >= formatStripItems.length}
                tabIndex={i >= formatStripItems.length ? -1 : undefined}
                className="glass-panel glow-card group w-56 shrink-0 overflow-hidden rounded-2xl p-3 sm:w-64"
              >
                <Placeholder
                  src={item.img}
                  label={item.label}
                  className="aspect-square rounded-xl border-white/10 bg-[#1a1a22] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <p className="mt-3 px-1 text-sm font-semibold text-white">{item.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
