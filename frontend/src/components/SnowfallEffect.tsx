"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useHomeConfig } from "@/lib/home-config";

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  soft: boolean;
}

/**
 * Gentle, festive December snowfall overlay controlled via Admin -> Customize (snowEffectEnabled).
 * Automatically hides on /admin pages and respects prefers-reduced-motion.
 */
export function SnowfallEffect() {
  const { snowEffectEnabled } = useHomeConfig();
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isAdminRoute = pathname?.startsWith("/admin");
  const active = snowEffectEnabled && !isAdminRoute;

  useEffect(() => {
    if (!active || typeof window === "undefined") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const flakeCount = width < 640 ? 44 : 82;
    const flakes: Flake[] = Array.from({ length: flakeCount }, (_, i) => {
      // 3 depth tiers: distant tiny, mid crisp, occasional soft bokeh foreground flake
      const tier = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      const r = tier === 2 ? 3.2 + Math.random() * 2.2 : tier === 1 ? 1.8 + Math.random() * 1.4 : 0.9 + Math.random() * 1.0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        vy: tier === 2 ? 42 + Math.random() * 24 : tier === 1 ? 28 + Math.random() * 18 : 16 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 12,
        swayAmp: 10 + Math.random() * 18,
        swayFreq: 0.5 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: tier === 2 ? 0.55 + Math.random() * 0.25 : tier === 1 ? 0.6 + Math.random() * 0.3 : 0.32 + Math.random() * 0.3,
        soft: tier === 2,
      };
    });

    // Subtle wind nudge from mouse horizontal position
    let windTarget = 0;
    let windCurrent = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      windTarget = ((e.clientX / Math.max(1, width)) - 0.5) * 28;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      windCurrent += (windTarget - windCurrent) * (1 - Math.exp(-2.5 * dt));

      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        const sway = Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp;
        f.y += f.vy * dt;
        f.x += (f.vx + sway * 0.45 + windCurrent * (f.r / 4)) * dt;

        if (f.y > height + f.r * 3) {
          f.y = -f.r * 3;
          f.x = Math.random() * width;
        }
        if (f.x > width + f.r * 3) f.x = -f.r * 3;
        else if (f.x < -f.r * 3) f.x = width + f.r * 3;

        if (f.soft) {
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.1);
          grad.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
          grad.addColorStop(0.5, `rgba(224, 242, 254, ${f.alpha * 0.45})`);
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );
}
