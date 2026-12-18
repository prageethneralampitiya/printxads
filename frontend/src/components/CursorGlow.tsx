"use client";

import { useEffect, useRef } from "react";

const GLOW_SIZE = 300;
const HALF = GLOW_SIZE / 2;

/**
 * Focused, vivid, silky-smooth cursor glow following the mouse pointer.
 * Zero-overhead on mobile (only activates on mouse movement) and sleeps automatically when settled.
 */
export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = glowRef.current;
    if (!el) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let visible = false;
    let rafId = 0;
    let lastTs = 0;

    const tick = (now: number) => {
      const dt = lastTs ? Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;

      const ease = 1 - Math.exp(-8.5 * dt);
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;

      el.style.transform = `translate3d(${(current.x - HALF).toFixed(2)}px, ${(current.y - HALF).toFixed(2)}px, 0)`;

      // Stop RAF loop once settled within 0.3px so CPU stays at 0% when mouse is idle
      if (Math.abs(target.x - current.x) > 0.3 || Math.abs(target.y - current.y) > 0.3) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    };

    const startLoop = () => {
      if (!rafId) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updatePos = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      if (!visible) {
        current.x = x;
        current.y = y;
        el.style.transform = `translate3d(${(x - HALF).toFixed(2)}px, ${(y - HALF).toFixed(2)}px, 0)`;
        visible = true;
        el.style.opacity = "1";
      }
      startLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      updatePos(e.clientX, e.clientY);
    };

    const onLeave = () => {
      visible = false;
      el.style.opacity = "0";
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[60] hidden rounded-full opacity-0 blur-2xl transition-opacity duration-500 will-change-transform mix-blend-screen md:block"
      style={{
        width: `${GLOW_SIZE}px`,
        height: `${GLOW_SIZE}px`,
        background:
          "radial-gradient(circle, rgba(167, 139, 250, 0.55) 0%, rgba(124, 92, 255, 0.4) 24%, rgba(91, 70, 246, 0.22) 48%, rgba(56, 189, 248, 0.08) 68%, rgba(0, 0, 0, 0) 86%)",
      }}
    />
  );
}
