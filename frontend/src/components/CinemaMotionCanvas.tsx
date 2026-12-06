"use client";

import { useEffect, useRef } from "react";
import type { VideoCinemaThemeId } from "@/data/video-cinema-themes";

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

/**
 * Built-in 60 FPS cinematic canvas backdrop & opening animation.
 * Gives every Video Cinema template a rich, pre-built animated "video" look
 * without requiring the customer to upload any MP4 files.
 */
export function CinemaMotionCanvas({
  themeId,
  mode,
  reducedMotion = false,
}: {
  themeId: VideoCinemaThemeId;
  mode: "opening" | "hero";
  reducedMotion?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 400;
    const H = mode === "opening" ? 680 : 480;
    canvas.width = W;
    canvas.height = H;

    const palette =
      themeId === "ariya-pearl"
        ? { bg1: "#f6efe2", bg2: "#e8dcc6", bg3: "#d4c09c", glow: "#d4af63", accent: "#fffdf8", secondary: "#b89650" }
        : themeId === "golden-poruwa"
        ? { bg1: "#4f1322", bg2: "#2d0912", bg3: "#180409", glow: "#f3c96b", accent: "#ffe9b0", secondary: "#ce2b59" }
        : themeId === "emerald-nikah"
        ? { bg1: "#124a38", bg2: "#0a2e23", bg3: "#051913", glow: "#e6c45a", accent: "#fff3c4", secondary: "#2dd4bf" }
        : { bg1: "#16264a", bg2: "#0b1429", bg3: "#050914", glow: "#f0d084", accent: "#ffffff", secondary: "#6384d4" };

    const count = mode === "opening" ? 42 : 30;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: ((i * 73) % W),
      y: ((i * 119) % H),
      r: (i % 4) * 1.4 + 1.4,
      vx: ((i % 5) - 2) * 0.14,
      vy: mode === "opening" ? -0.45 - (i % 4) * 0.18 : -0.22 - (i % 3) * 0.12,
      alpha: 0.25 + (i % 5) * 0.14,
      phase: i * 0.7,
    }));

    let rafId = 0;
    let startTs = 0;

    const drawFrame = (ts: number) => {
      if (!startTs) startTs = ts;
      const t = reducedMotion ? 1.2 : (ts - startTs) / 1000;

      // 1. Breathing cinematic gradient sky/backdrop
      const shift = Math.sin(t * 0.45) * 28;
      const bg = ctx.createLinearGradient(0, shift, W * 0.4, H + shift);
      bg.addColorStop(0, palette.bg1);
      bg.addColorStop(0.55, palette.bg2);
      bg.addColorStop(1, palette.bg3);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 2. Soft moving cinematic light rays / radial halo
      const haloX = W / 2 + Math.sin(t * 0.55) * 36;
      const haloY = mode === "opening" ? H * 0.44 - Math.min(t * 18, 45) : H * 0.34 + Math.cos(t * 0.4) * 14;
      const haloRadius = mode === "opening" ? 170 + Math.sin(t * 1.8) * 28 : 190 + Math.sin(t * 0.8) * 18;
      const rad = ctx.createRadialGradient(haloX, haloY, 8, haloX, haloY, haloRadius);
      rad.addColorStop(0, `${palette.glow}55`);
      rad.addColorStop(0.45, `${palette.glow}1e`);
      rad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);

      // 3. Theme-specific architectural / poetic motion motif
      ctx.save();
      ctx.strokeStyle = `${palette.glow}88`;
      ctx.lineWidth = 1.4;

      if (themeId === "golden-poruwa") {
        // Ornamental Kandyan Poruwa arch & warm oil-lamp flicker
        const archY = mode === "opening" ? H * 0.46 : H * 0.42;
        const pulse = 1 + Math.sin(t * 2.2) * 0.025;
        ctx.translate(W / 2, archY);
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.moveTo(-125, 110);
        ctx.lineTo(-125, -20);
        ctx.quadraticCurveTo(-125, -110, 0, -135);
        ctx.quadraticCurveTo(125, -110, 125, -20);
        ctx.lineTo(125, 110);
        ctx.stroke();

        ctx.strokeStyle = `${palette.glow}44`;
        ctx.beginPath();
        ctx.moveTo(-110, 105);
        ctx.lineTo(-110, -16);
        ctx.quadraticCurveTo(-110, -96, 0, -118);
        ctx.quadraticCurveTo(110, -96, 110, -16);
        ctx.lineTo(110, 105);
        ctx.stroke();

        // Ceremonial lamp glow points
        [-95, 95].forEach((lx, idx) => {
          const flame = 8 + Math.sin(t * 7 + idx * 2) * 2.2;
          const fg = ctx.createRadialGradient(lx, 55, 1, lx, 55, flame * 3);
          fg.addColorStop(0, "#fff5cc");
          fg.addColorStop(0.4, "#f5b94288");
          fg.addColorStop(1, "rgba(245,185,66,0)");
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(lx, 55, flame * 3, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (themeId === "emerald-nikah") {
        // Pointed Nikah Islamic arch + gently swaying lanterns
        const archY = mode === "opening" ? H * 0.46 : H * 0.42;
        ctx.translate(W / 2, archY);
        ctx.beginPath();
        ctx.moveTo(-120, 110);
        ctx.lineTo(-120, -15);
        ctx.bezierCurveTo(-120, -85, -40, -115, 0, -142);
        ctx.bezierCurveTo(40, -115, 120, -85, 120, -15);
        ctx.lineTo(120, 110);
        ctx.stroke();

        // Hanging swaying lanterns
        [-70, 0, 70].forEach((lx, idx) => {
          const sway = Math.sin(t * 1.3 + idx * 1.4) * 5;
          const cordLen = idx === 1 ? 65 : 95;
          ctx.strokeStyle = `${palette.glow}77`;
          ctx.beginPath();
          ctx.moveTo(lx, -145);
          ctx.lineTo(lx + sway, -145 + cordLen);
          ctx.stroke();

          const lg = ctx.createRadialGradient(lx + sway, -145 + cordLen + 8, 2, lx + sway, -145 + cordLen + 8, 24);
          lg.addColorStop(0, "#fff7d1");
          lg.addColorStop(0.5, `${palette.glow}66`);
          lg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx + sway, -145 + cordLen + 8, 24, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (themeId === "midnight-film") {
        // Drifting moonlit clouds + crescent moon + shooting star
        ctx.translate(W / 2, mode === "opening" ? H * 0.34 : H * 0.28);
        const moonGlow = ctx.createRadialGradient(0, 0, 14, 0, 0, 72);
        moonGlow.addColorStop(0, "#fff7deaa");
        moonGlow.addColorStop(0.4, "#e2c17b33");
        moonGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = moonGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff6dc";
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();

        // Soft drifting cloud bands
        for (let c = 0; c < 3; c++) {
          const cx = ((t * (12 + c * 5) + c * 150) % (W + 180)) - W / 2 - 90;
          const cy = 55 + c * 28;
          ctx.fillStyle = `rgba(180, 200, 240, ${0.06 + c * 0.025})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 95, 20, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Ariya Pearl: rotating delicate floral/pearl halo rings
        ctx.translate(W / 2, mode === "opening" ? H * 0.42 : H * 0.38);
        ctx.rotate(t * 0.08);
        ctx.strokeStyle = `${palette.secondary}66`;
        ctx.beginPath();
        ctx.arc(0, 0, 112, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, 124, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Pearl nodes around wreath
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const px = Math.cos(ang) * 112;
          const py = Math.sin(ang) * 112;
          ctx.fillStyle = "#fffdf8";
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 4. Floating bokeh & golden dust particles
      for (const p of particles) {
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(t + p.phase) * 0.18;
          p.y += p.vy;
          if (p.y < -12) {
            p.y = H + 12;
            p.x = (p.x + 97) % W;
          }
          if (p.x < -10) p.x = W + 10;
          if (p.x > W + 10) p.x = -10;
        }
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + p.phase);
        const pg = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, p.r * 3.2);
        pg.addColorStop(0, palette.accent);
        pg.addColorStop(0.5, `${palette.glow}66`);
        pg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. Opening-mode golden light-sweep flare
      if (mode === "opening" && !reducedMotion) {
        const sweepX = ((t * 220) % (W + 240)) - 120;
        const flare = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 70, H);
        flare.addColorStop(0, "rgba(255,255,255,0)");
        flare.addColorStop(0.5, `${palette.glow}2e`);
        flare.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = flare;
        ctx.fillRect(0, 0, W, H);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [themeId, mode, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
    />
  );
}
