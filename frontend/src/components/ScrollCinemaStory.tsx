"use client";

import { useEffect, useRef, useState } from "react";

export interface StorySceneFrame {
  image: string;
  eyebrow: string;
  caption: string;
}

export const ROYAL_ARRIVAL_SCENES: StorySceneFrame[] = [
  {
    image: "/images/invitations/arrival-1-car.jpg",
    eyebrow: "Scene I · The Arrival",
    caption: "A golden afternoon, a vintage ride to forever",
  },
  {
    image: "/images/invitations/arrival-2-couple.jpg",
    eyebrow: "Scene II · Hand in Hand",
    caption: "Stepping out together into a brand new chapter",
  },
  {
    image: "/images/invitations/arrival-3-arch.jpg",
    eyebrow: "Scene III · Forever Begins",
    caption: "Walking toward our vows under golden light",
  },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Sticky Apple-style scroll-scrubbed cinematic story stage.
 * As the guest scrolls inside the invitation, camera zoom, parallax,
 * golden vignette, and scene crossfades scrub smoothly across 3 bespoke scenes.
 */
export function ScrollCinemaStory({
  scrollContainerRef,
  scenes = ROYAL_ARRIVAL_SCENES,
  brideName,
  groomName,
  dateLabel,
  greeting,
  accent,
  pageBg,
  compact = false,
  reducedMotion = false,
}: {
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  scenes?: StorySceneFrame[];
  brideName: string;
  groomName: string;
  dateLabel: string;
  greeting: string;
  accent: string;
  pageBg: string;
  compact?: boolean;
  reducedMotion?: boolean;
}) {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const scroller = scrollContainerRef.current;
    const runway = runwayRef.current;
    if (!scroller || !runway) return;

    let rafId = 0;
    const update = () => {
      const runwayHeight = runway.offsetHeight;
      const viewportHeight = scroller.clientHeight || (compact ? 620 : 760);
      const maxScroll = Math.max(1, runwayHeight - viewportHeight);
      const relativeTop = scroller.scrollTop - runway.offsetTop;
      setProgress(clamp01(relativeTop / maxScroll));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, [scrollContainerRef, compact]);

  // Compute smooth overlapping opacities & Ken Burns camera zoom for each of the 3 scenes
  const sceneCount = scenes.length;
  const activeIdx = Math.min(sceneCount - 1, Math.floor(progress * sceneCount));

  return (
    <section
      ref={runwayRef}
      aria-label="Cinematic wedding arrival story"
      className="relative w-full"
      style={{ height: compact ? "1650px" : "2100px" }}
    >
      <div
        className="sticky top-0 w-full overflow-hidden"
        style={{ height: compact ? "560px" : "700px", backgroundColor: pageBg }}
      >
        {/* Crossfading & Zooming Storyboard Frames */}
        {scenes.map((scene, idx) => {
          const segment = 1 / sceneCount;
          const start = idx * segment;
          const localP = clamp01((progress - start) / segment);

          let opacity = 0;
          if (idx === 0) {
            opacity = progress < segment * 0.85 ? 1 : clamp01(1 - (progress - segment * 0.85) / (segment * 0.35));
          } else if (idx === sceneCount - 1) {
            opacity = clamp01((progress - (start - segment * 0.2)) / (segment * 0.35));
          } else {
            const fadeIn = clamp01((progress - (start - segment * 0.2)) / (segment * 0.35));
            const fadeOut =
              progress < start + segment * 0.85
                ? 1
                : clamp01(1 - (progress - (start + segment * 0.85)) / (segment * 0.35));
            opacity = Math.min(fadeIn, fadeOut);
          }

          const scale = reducedMotion ? 1.02 : 1.02 + localP * 0.12;
          const translateY = reducedMotion ? 0 : (localP - 0.5) * -18;

          return (
            <div
              key={scene.image}
              className="absolute inset-0 will-change-transform"
              style={{
                opacity,
                transform: `scale(${scale.toFixed(4)}) translate3d(0, ${translateY.toFixed(1)}px, 0)`,
                transition: reducedMotion ? "opacity 0.2s ease" : "opacity 0.18s linear",
              }}
            >
              <img
                src={scene.image}
                alt={scene.caption}
                className="h-full w-full object-cover"
              />
            </div>
          );
        })}

        {/* Cinematic Top & Bottom Vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(10,12,14,0.48) 0%, rgba(10,12,14,0.12) 38%, rgba(10,12,14,0.62) 78%, ${pageBg} 100%)`,
          }}
        />

        {/* Top Couple Title Header (subtle parallax lift) */}
        <div
          className="relative z-10 px-5 pt-7 text-center text-white"
          style={{
            transform: reducedMotion ? "none" : `translate3d(0, ${(-progress * 14).toFixed(1)}px, 0)`,
          }}
        >
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>
            {greeting}
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold leading-tight drop-shadow-[0_2px_14px_rgba(0,0,0,0.65)]">
            {brideName}
            <span className="mx-2 font-serif italic font-normal" style={{ color: accent }}>
              &amp;
            </span>
            {groomName}
          </h2>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.24em] text-white/85">
            {dateLabel}
          </p>
        </div>

        {/* Bottom Synchronized Scene Caption + Scroll Filmstrip Indicator */}
        <div className="absolute inset-x-0 bottom-7 z-10 px-5 text-center text-white">
          <p
            className="font-mono text-[9px] font-bold uppercase tracking-[0.28em]"
            style={{ color: accent }}
          >
            {scenes[activeIdx]?.eyebrow}
          </p>
          <p className="mx-auto mt-1.5 max-w-[260px] text-xs font-medium leading-relaxed text-white/90 drop-shadow">
            {scenes[activeIdx]?.caption}
          </p>

          {/* 3-Scene Filmstrip Progress Bars */}
          <div className="mx-auto mt-3.5 flex max-w-[160px] items-center gap-1.5" aria-hidden="true">
            {scenes.map((s, idx) => {
              const seg = 1 / sceneCount;
              const fill = clamp01((progress - idx * seg) / seg);
              return (
                <div key={s.image} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.round(fill * 100)}%`, backgroundColor: accent }}
                  />
                </div>
              );
            })}
          </div>

          {/* Scroll Cue (fades out once user starts scrolling) */}
          <p
            className="mt-3 font-mono text-[9px] uppercase tracking-[0.24em] text-white/75 transition-opacity duration-300"
            style={{ opacity: progress < 0.08 ? 1 : 0 }}
          >
            Scroll to watch our arrival ↓
          </p>
        </div>
      </div>
    </section>
  );
}
