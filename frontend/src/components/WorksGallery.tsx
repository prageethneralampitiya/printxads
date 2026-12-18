"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type WorkGalleryItem, useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";

function MarqueeRow({
  items,
  direction,
  speedPxPerSec = 42,
  onSelect,
}: {
  items: WorkGalleryItem[];
  direction: "right" | "left";
  speedPxPerSec?: number;
  onSelect: (item: WorkGalleryItem) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  // Repeat items enough times so even a row with 1-3 photos fills wide 4K screens seamlessly
  const repeated = useMemo(() => {
    if (items.length === 0) return [];
    const minPerSet = Math.max(1, Math.ceil(8 / items.length));
    const singleSet: WorkGalleryItem[] = [];
    for (let i = 0; i < minPerSet; i++) singleSet.push(...items);
    // 3 identical sets for seamless infinite wrapping in both directions
    return [...singleSet, ...singleSet, ...singleSet];
  }, [items]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || repeated.length === 0) return;

    let setWidth = el.scrollWidth / 3;
    let floatPos = setWidth > 0 ? setWidth : el.scrollLeft;
    if (setWidth > 0 && el.scrollLeft === 0) {
      el.scrollLeft = setWidth;
    }

    let inView = false;
    let rafId = 0;
    let lastTime = performance.now();

    const measure = () => {
      setWidth = el.scrollWidth / 3;
    };

    const tick = (now: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!draggingRef.current && setWidth > 0) {
        const delta = speedPxPerSec * dt;
        if (direction === "right") {
          floatPos -= delta;
          if (floatPos <= setWidth * 0.25) floatPos += setWidth;
        } else {
          floatPos += delta;
          if (floatPos >= setWidth * 1.75) floatPos -= setWidth;
        }
        el.scrollLeft = floatPos;
      } else {
        floatPos = el.scrollLeft;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        inView = visible;
        if (visible) {
          measure();
          floatPos = el.scrollLeft || setWidth;
          if (!rafId) {
            lastTime = performance.now();
            rafId = window.requestAnimationFrame(tick);
          }
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(el);

    const ro = new ResizeObserver(measure);
    ro.observe(el);

    return () => {
      io.disconnect();
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [direction, repeated.length, speedPxPerSec]);

  if (items.length === 0) return null;

  function nudge(px: number) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: px, behavior: "smooth" });
  }

  return (
    <div className="group/row relative">
      {/* Subtle left/right manual controls */}
      <button
        type="button"
        onClick={() => nudge(-320)}
        aria-label="Scroll row left"
        className="absolute left-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-sm text-white backdrop-blur-md transition opacity-0 group-hover/row:opacity-100 hover:bg-[#5b46f6] md:flex"
      >
        ←
      </button>
      <button
        type="button"
        onClick={() => nudge(320)}
        aria-label="Scroll row right"
        className="absolute right-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-sm text-white backdrop-blur-md transition opacity-0 group-hover/row:opacity-100 hover:bg-[#5b46f6] md:flex"
      >
        →
      </button>

      <div
        ref={scrollerRef}
        onPointerDown={(e) => {
          const el = scrollerRef.current;
          if (!el) return;
          draggingRef.current = true;
          movedRef.current = false;
          setIsDragging(true);
          startXRef.current = e.clientX;
          startScrollRef.current = el.scrollLeft;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const el = scrollerRef.current;
          if (!el) return;
          const dx = e.clientX - startXRef.current;
          if (Math.abs(dx) > 6) movedRef.current = true;
          el.scrollLeft = startScrollRef.current - dx;
        }}
        onPointerUp={() => {
          draggingRef.current = false;
          setIsDragging(false);
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
          setIsDragging(false);
        }}
        onPointerLeave={() => {
          if (draggingRef.current) {
            draggingRef.current = false;
            setIsDragging(false);
          }
        }}
        className={`flex gap-4 overflow-x-auto px-4 py-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {repeated.map((item, idx) => (
          <button
            key={`${item.id}-${idx}`}
            type="button"
            onClick={() => {
              if (!movedRef.current) onSelect(item);
            }}
            className="group relative aspect-[16/10] w-60 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#181820] text-left shadow-[0_12px_32px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:-translate-y-1 hover:border-[#6d4aff]/60 sm:w-72 md:w-80 2xl:w-96"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.img}
              alt={item.title || "Print X work sample"}
              draggable={false}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 opacity-90">
              {item.title && (
                <p className="truncate font-display text-xs font-bold tracking-wide text-white sm:text-sm">
                  {item.title}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function WorksGallery() {
  const config = useHomeConfig();
  const [lang] = useLang();
  const tr = UI_COPY[lang].sections;
  const [selected, setSelected] = useState<WorkGalleryItem | null>(null);

  const worksEyebrow = (lang !== "en" && tr.worksEyebrow) || config.worksEyebrow;
  const worksHeading = (lang !== "en" && tr.worksHeading) || config.worksHeading;
  const worksSubtitle = (lang !== "en" && tr.worksSubtitle) || config.worksSubtitle;

  const allItems = useMemo(
    () =>
      (config.worksGallery ?? []).map((w) => ({
        ...w,
        title: (lang !== "en" && tr.worksTitles[w.id]) || w.title,
      })),
    [config.worksGallery, lang, tr.worksTitles],
  );
  const row1 = allItems.filter((w) => w.row === 1);
  const row2 = allItems.filter((w) => w.row === 2);
  const row3 = allItems.filter((w) => w.row === 3);

  if (allItems.length === 0) return null;

  return (
    <section className="border-t border-white/10 py-16 md:py-24 overflow-hidden" aria-labelledby="works-h">
      <div className="container-x mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#a799ff]">
            <span className="h-2 w-2 rounded-full bg-[#5b46f6] shadow-[0_0_10px_#5b46f6]" />
            {worksEyebrow}
          </p>
          <h2 id="works-h" className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
            {worksHeading}
          </h2>
          {worksSubtitle && (
            <p className="mt-2 max-w-2xl text-sm text-white/70">{worksSubtitle}</p>
          )}
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-white/45">
          {tr.dragHint}
        </span>
      </div>

      {/* 3 Horizontal Auto-Moving + Manually Draggable Rows */}
      <div className="space-y-4">
        {/* Row 1 -> moves RIGHT */}
        <MarqueeRow items={row1} direction="right" speedPxPerSec={42} onSelect={setSelected} />
        {/* Row 2 (Middle) -> moves LEFT (opposite direction) */}
        <MarqueeRow items={row2} direction="left" speedPxPerSec={46} onSelect={setSelected} />
        {/* Row 3 -> moves RIGHT */}
        <MarqueeRow items={row3} direction="right" speedPxPerSec={40} onSelect={setSelected} />
      </div>

      {/* Lightbox Preview Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#141418] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.img}
              alt={selected.title || "Our work"}
              className="max-h-[75vh] w-full object-contain bg-black"
            />
            <div className="flex items-center justify-between gap-4 border-t border-white/10 px-5 py-3.5">
              <p className="font-display text-sm font-bold text-white sm:text-base">
                {selected.title || "PRINT X ADS.LK · Recent Work"}
              </p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full border border-white/25 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                {tr.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
