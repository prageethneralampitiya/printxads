"use client";

import { useEffect, useRef } from "react";

const GLOW_SIZE = 300;
const HALF = GLOW_SIZE / 2;

/**
 * Focused, vivid, silky-smooth cursor glow following the mouse pointer.
 * Uses frame-rate-independent exponential damping and direct DOM transforms (zero React re-renders).
 */
export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = glowRef.current;
    if (!el) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const current = { x: target.x, y: target.y };
    let visible = false;
    let rafId = 0;
    let lastTs = performance.now();

    const updatePos = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      if (!visible) {
        current.x = target.x;
        current.y = target.y;
        visible = true;
        el.style.opacity = "1";
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      updatePos(e.clientX, e.clientY);
    };

    const onMouseMove = (e: MouseEvent) => {
      updatePos(e.clientX, e.clientY);
    };

    const onLeave = () => {
      visible = false;
      el.style.opacity = "0";
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Silky frame-rate-independent smoothing
      const ease = 1 - Math.exp(-8.5 * dt);
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;

      el.style.transform = `translate3d(${(current.x - HALF).toFixed(2)}px, ${(current.y - HALF).toFixed(2)}px, 0)`;
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[60] rounded-full opacity-0 blur-2xl transition-opacity duration-500 will-change-transform mix-blend-screen"
      style={{
        width: `${GLOW_SIZE}px`,
        height: `${GLOW_SIZE}px`,
        background:
          "radial-gradient(circle, rgba(167, 139, 250, 0.55) 0%, rgba(124, 92, 255, 0.4) 24%, rgba(91, 70, 246, 0.22) 48%, rgba(56, 189, 248, 0.08) 68%, rgba(0, 0, 0, 0) 86%)",
      }}
    />
  );
}
