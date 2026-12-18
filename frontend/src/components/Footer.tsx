"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";

export function Footer() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { shop, testimonials } = useHomeConfig();
  const [lang] = useLang();
  const copy = UI_COPY[lang];
  const wa = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";
  const cards = isHome ? (testimonials ?? []) : [];

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const floatPosRef = useRef(0);
  const pausedRef = useRef(false);
  const dragStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || cards.length === 0) return;

    floatPosRef.current = el.scrollLeft;
    let half = el.scrollWidth / 2;
    let inView = false;
    let rafId = 0;
    let lastTs = performance.now();
    const speedPxPerSec = 42;

    const measure = () => {
      half = el.scrollWidth / 2;
    };

    const tick = (now: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (!pausedRef.current && !dragStateRef.current.active) {
        if (half > 0) {
          floatPosRef.current += speedPxPerSec * dt;
          if (floatPosRef.current >= half) {
            floatPosRef.current -= half;
          }
          el.scrollLeft = floatPosRef.current;
        }
      } else {
        floatPosRef.current = el.scrollLeft;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        inView = visible;
        if (visible) {
          measure();
          floatPosRef.current = el.scrollLeft;
          if (!rafId) {
            lastTs = performance.now();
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
  }, [cards.length]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
    };
    setIsDragging(true);
    el.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = scrollerRef.current;
    if (!el || !dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    let next = dragStateRef.current.scrollLeft - dx;
    const half = el.scrollWidth / 2;
    if (half > 0) {
      if (next < 0) next += half;
      else if (next >= half) next -= half;
    }
    el.scrollLeft = next;
    floatPosRef.current = next;
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const el = scrollerRef.current;
    dragStateRef.current.active = false;
    setIsDragging(false);
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  }

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#0e0e11] text-white/85">
      <div
        className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full blur-[120px] opacity-25"
        style={{ backgroundColor: "#5b46f6" }}
        aria-hidden="true"
      />

      {/* Auto-Scrolling & Draggable Client Comment Cards */}
      {cards.length > 0 && (
        <div className="relative z-10 border-b border-white/10 py-12">
          <div className="container-x mb-4 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#a799ff]">
              Client Stories &amp; Reviews
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Trusted Across Sri Lanka
            </h2>
          </div>

          <div
            ref={scrollerRef}
            onMouseEnter={() => {
              pausedRef.current = true;
            }}
            onMouseLeave={() => {
              pausedRef.current = false;
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`w-full select-none overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <div className="flex w-max gap-6 px-4">
              {[...cards, ...cards, ...cards, ...cards].map((card, idx) => (
                <div key={`${card.id}-${idx}`} className="w-[270px] shrink-0 pt-10">
                  <article className="relative flex h-full flex-col items-center justify-between rounded-3xl border border-white/12 bg-[#16161c] px-5 pb-5 pt-14 text-center shadow-[0_14px_34px_rgba(0,0,0,0.4)] transition-colors hover:border-[#5b46f6]/50">
                    {/* Floating Circular Image */}
                    <div className="pointer-events-none absolute -top-9 left-1/2 h-[74px] w-[74px] -translate-x-1/2 overflow-hidden rounded-full border-4 border-[#0e0e11] bg-[#22222c] shadow-lg ring-2 ring-white/15">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={card.imageUrl || "/images/hero-main.jpg"}
                        alt={card.name}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white">
                        {card.name}
                      </h3>
                      <p className="mt-2.5 text-xs leading-relaxed text-white/70 line-clamp-4">
                        {card.comment}
                      </p>
                    </div>

                    {card.badge && (
                      <span className="mt-4 inline-flex items-center rounded-full border border-white/15 bg-white/95 px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0e0e11] shadow-sm">
                        {card.badge}
                      </span>
                    )}
                  </article>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="container-x relative z-10 grid gap-10 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <p className="flex items-center gap-2 font-display text-xl tracking-[0.18em] text-white">
            {shop.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={shop.logoUrl} alt={shop.brandName} className="h-8 max-w-[140px] object-contain" />
            ) : (
              <>
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#5b46f6] shadow-[0_0_12px_#5b46f6]" aria-hidden="true" />
                {shop.brandName}
              </>
            )}
          </p>
          <p className="mt-3 max-w-sm text-sm text-white/65">
            {(lang !== "en" && copy.footer.tagline) || shop.tagline}
          </p>
          <p className="mt-4 text-xs text-white/50">{shop.address}</p>
        </div>
        <nav aria-label="Services">
          <p className="text-xs uppercase tracking-[0.2em] text-[#a799ff]">{copy.footer.platform}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-white/75 hover:text-white" href="/events">{copy.nav.events}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/print">{copy.nav.print}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/studio">{copy.footer.designStudio}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/invitations">{copy.nav.invitations}</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/track">{copy.nav.track}</Link></li>
          </ul>
        </nav>
        <nav aria-label="Customer Information">
          <p className="text-xs uppercase tracking-[0.2em] text-[#a799ff]">Customer Information</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-white/75 hover:text-white" href="/refund-policy">Refund &amp; Cancellation Policy</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/privacy-policy">Privacy Policy</Link></li>
            <li><Link className="text-white/75 hover:text-white" href="/terms">Terms &amp; Conditions</Link></li>
          </ul>
        </nav>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#a799ff]">{copy.footer.contact}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {shop.phone && <li className="text-white/75">{shop.phone}</li>}
            {shop.email && (
              <li>
                <a className="text-white/75 hover:text-white" href={`mailto:${shop.email}`}>{shop.email}</a>
              </li>
            )}
            <li>
              <a className="text-white/75 hover:text-white" href={`https://wa.me/${wa}`} rel="noopener noreferrer" target="_blank">
                WhatsApp
              </a>
            </li>
            <li><Link className="text-white/75 hover:text-white" href="/contact">{copy.footer.sendMessage}</Link></li>
            {shop.hours && <li className="pt-1 text-xs text-white/50">{shop.hours}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-white/55 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} {shop.brandName}. {copy.footer.rights}</p>
          <p>{copy.footer.priceNote}</p>
        </div>
      </div>
    </footer>
  );
}
