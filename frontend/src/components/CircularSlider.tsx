"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";

const HEADER_OFFSET_PX = 56; // Matches sticky Header h-14 (56px)

export function CircularSlider() {
  const config = useHomeConfig();
  const slides = config.circularSlides;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const currentIndexRef = useRef(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const transitionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lockScrollSyncUntilRef = useRef(0);

  const activateSlide = useCallback(
    (nextIdx: number) => {
      const target = ((nextIdx % slides.length) + slides.length) % slides.length;
      if (target === currentIndexRef.current) return;

      currentIndexRef.current = target;
      setCurrentIndex(target);

      setIsTransitioning(true);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = setTimeout(() => {
        setIsTransitioning(false);
      }, 220);
    },
    [slides.length],
  );

  // Scroll the page smoothly to the position corresponding to targetIdx
  const scrollToSlide = useCallback(
    (targetIdx: number) => {
      const clamped = ((targetIdx % slides.length) + slides.length) % slides.length;
      lockScrollSyncUntilRef.current = Date.now() + 650;
      activateSlide(clamped);

      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const stickyHeight = window.innerHeight - HEADER_OFFSET_PX;
        const totalScrollable = rect.height - stickyHeight;
        if (totalScrollable > 0) {
          const containerTop = window.scrollY + rect.top - HEADER_OFFSET_PX;
          // Aim into the middle of the slide's scroll slice so it lands cleanly
          const sliceCenter = (clamped + 0.5) / slides.length;
          const targetY = containerTop + sliceCenter * totalScrollable;
          window.scrollTo({ top: targetY, behavior: "smooth" });
        }
      }
    },
    [activateSlide, slides.length],
  );

  const prevSlide = useCallback(() => {
    scrollToSlide(currentIndexRef.current - 1);
  }, [scrollToSlide]);

  const nextSlide = useCallback(() => {
    scrollToSlide(currentIndexRef.current + 1);
  }, [scrollToSlide]);

  // Sticky scroll-driven slide synchronization (desktop >= 768px) & gentle auto-advance on mobile
  useEffect(() => {
    let rafId = 0;

    const syncFromScroll = () => {
      rafId = 0;
      if (window.innerWidth < 768) return;
      if (Date.now() < lockScrollSyncUntilRef.current) return;
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const stickyHeight = window.innerHeight - HEADER_OFFSET_PX;
      const totalScrollable = rect.height - stickyHeight;
      if (totalScrollable <= 0) return;

      const scrolled = HEADER_OFFSET_PX - rect.top;
      const progress = Math.max(0, Math.min(0.9999, scrolled / totalScrollable));
      const targetIdx = Math.floor(progress * slides.length);

      if (targetIdx !== currentIndexRef.current) {
        activateSlide(targetIdx);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncFromScroll);
      }
    };

    syncFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // On mobile (< 768px), auto-rotate gently so users never get stuck in a 340vh scroll trap
    const mobileTimer = window.setInterval(() => {
      if (window.innerWidth < 768 && slides.length > 1) {
        activateSlide(currentIndexRef.current + 1);
      }
    }, 3600);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearInterval(mobileTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [activateSlide, slides.length]);

  // Keyboard navigation when the circular stage is in view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > HEADER_OFFSET_PX;
      if (!inView) return;

      if (e.key === "ArrowLeft") prevSlide();
      else if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prevSlide, nextSlide]);

  const rawCurrent = slides[currentIndex] ?? slides[0]!;
  const [lang] = useLang();
  const cTr = lang === "en" ? undefined : UI_COPY[lang].circular.slides[rawCurrent.id];
  const current = cTr ? { ...rawCurrent, title: cTr.title, subtitle: cTr.subtitle } : rawCurrent;

  return (
    <section
      ref={containerRef}
      id="circular-showcase"
      aria-label="Circular Slider Showcase"
      className="relative w-full md:h-[340vh]"
    >
      <style>{`
        .px-slider-stage {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 32px 24px;
          overflow: hidden;
          width: 100%;
          transition: background 0.5s ease;
        }

        .px-slide-content {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 40px;
          width: 100%;
          max-width: 1120px;
        }

        .px-media-circle {
          width: 360px;
          height: 360px;
          border-radius: 50%;
          overflow: hidden;
          background: linear-gradient(145deg, #272258, #121216);
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
          flex-shrink: 0;
          position: relative;
        }

        .px-media-circle img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .px-slide-text-wrap {
          position: relative;
          margin-left: 0;
          z-index: 3;
          transition: opacity 0.25s ease, transform 0.3s ease;
        }

        .px-slide-title {
          font-size: clamp(1.75rem, 5vw, 4.25rem);
          font-weight: 700;
          line-height: 1.05;
          color: #ffffff;
          letter-spacing: -0.02em;
          text-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
        }

        .is-transitioning .px-slide-text-wrap {
          opacity: 0.3;
          transform: translateY(10px);
        }

        .px-edge-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 4;
          width: 56px;
          height: 36px;
          border-radius: 999px;
          border: none;
          color: #ffffff;
          font-size: 16px;
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: transform 0.2s ease, filter 0.2s ease;
        }

        .px-edge-arrow:hover {
          transform: translateY(-50%) scale(1.08);
          filter: brightness(1.18);
        }

        .px-edge-arrow--prev {
          left: 20px;
        }

        .px-edge-arrow--next {
          right: 20px;
        }

        .px-bottom-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 36px;
          background-color: #ffffff;
          border-top: 1px solid #e4e4e7;
        }

        .px-pill-outline-btn {
          padding: 10px 24px;
          border-radius: 999px;
          border: 1px solid #d4d4d8;
          background-color: #ffffff;
          color: #111111;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          cursor: pointer;
          transition: border-color 0.2s ease, background-color 0.2s ease;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .px-pill-outline-btn:hover {
          border-color: #111111;
          background-color: #fafafa;
        }

        .px-coffee-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 22px;
          border-radius: 10px;
          background-color: #ffdd00;
          color: #111111;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          transition: filter 0.2s ease;
        }

        .px-coffee-btn:hover {
          filter: brightness(0.96);
        }

        @media (min-width: 1536px) {
          .px-slide-content {
            max-width: 1320px;
          }
          .px-media-circle {
            width: 420px;
            height: 420px;
          }
        }

        @media (max-width: 900px) {
          .px-media-circle {
            width: 270px;
            height: 270px;
          }
          .px-slide-text-wrap {
            margin-left: -80px;
          }
        }

        @media (max-width: 640px) {
          .px-slide-content {
            flex-direction: column;
            gap: 18px;
          }
          .px-media-circle {
            width: 200px;
            height: 200px;
          }
          .px-slide-text-wrap {
            margin-left: 0;
            text-align: center;
            min-height: 112px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            width: 100%;
          }
          .px-bottom-bar {
            flex-direction: column;
            padding: 14px 20px;
          }
        }
      `}</style>

      {/* Compact non-sticky slider on mobile (zero stuck scroll), full sticky stage on desktop */}
      <div className="relative flex min-h-[430px] w-full flex-col overflow-hidden shadow-xl md:sticky md:top-14 md:z-20 md:h-[calc(100dvh-3.5rem)]">
        {/* Hero Slider Stage */}
        <div
          className={`px-slider-stage flex-1 py-12 md:py-8 ${isTransitioning ? "is-transitioning" : ""}`}
          style={{ background: current.radialBg }}
        >
          {/* Curved Accent Circle Overlay */}
          <div
            className="pointer-events-none absolute -top-[15%] -right-[12%] h-[130%] w-[62%] rounded-full transition-all duration-500"
            style={{ background: current.curvedOverlay }}
            aria-hidden="true"
          />

          {/* Circular Media + Overlapping Title */}
          <div className="px-slide-content">
            <div className="px-media-circle">
              {slides.map((s, idx) => {
                const active = idx === currentIndex;
                return (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={s.image + s.title}
                    src={s.image}
                    alt={s.alt}
                    loading={idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                    style={{
                      opacity: active ? 1 : 0,
                      transform: active ? "scale(1)" : "scale(0.92)",
                      zIndex: active ? 2 : 1,
                    }}
                  />
                );
              })}
            </div>

            <div className="px-slide-text-wrap">
              <h2 className="px-slide-title">{current.title}</h2>
              <p className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-white/85 drop-shadow md:text-sm">
                {current.subtitle}
              </p>
            </div>
          </div>

          {/* Mobile quick tap controls (dots + prev/next) */}
          <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 md:hidden">
            <button
              type="button"
              onClick={() => activateSlide(currentIndex - 1)}
              aria-label="Previous slide"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/30 text-xs text-white backdrop-blur-md active:scale-95"
            >
              ←
            </button>
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => activateSlide(idx)}
                  aria-label={`Show ${s.title}`}
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: idx === currentIndex ? "22px" : "7px",
                    backgroundColor: idx === currentIndex ? "#ffffff" : "rgba(255,255,255,0.4)",
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => activateSlide(currentIndex + 1)}
              aria-label="Next slide"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/30 text-xs text-white backdrop-blur-md active:scale-95"
            >
              →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
