"use client";

import { useCallback, useState } from "react";
import { useHomeConfig } from "@/lib/home-config";

export function LetsConnectSection() {
  const { shop } = useHomeConfig();
  const wa = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94701434949";
  const email = shop.email || "hello@printxads.lk";
  const phone = shop.phone || "+94 70 143 4949";

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [activeLabel, setActiveLabel] = useState<string | null>(null);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  }, []);

  const handlePointerLeave = useCallback(() => {
    setTilt({ x: 0, y: 0 });
    setActiveLabel(null);
  }, []);

  return (
    <section
      aria-labelledby="lets-connect-heading"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-hidden border-t border-white/10 bg-[#0d0c18] py-20 md:py-28"
    >
      {/* Subtle ambient background glow matching the site's dark-violet palette */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at 50% 58%, rgba(124, 92, 255, 0.16) 0%, rgba(56, 189, 248, 0.08) 34%, transparent 68%)",
        }}
      />

      <div className="container-x relative z-10 flex flex-col items-center text-center">
        {/* Heading */}
        <h2
          id="lets-connect-heading"
          className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl"
          style={{
            background: "linear-gradient(90deg, #a799ff 0%, #93c5fd 55%, #a5f3fc 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Let&apos;s Connect
        </h2>

        {/* Concise friendly subtitle */}
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
          Have a question or a print project in mind? Let&apos;s connect — we&apos;re here to help
          and excited to bring your banners, boards, stickers, and designs to life.
        </p>

        {/* Interactive 3D Avatar + Floating Glossy 3D Contact Squircle Tiles */}
        <div
          className="relative mt-12 flex h-[340px] w-full max-w-[540px] items-center justify-center sm:h-[380px]"
          style={{ perspective: "1000px" }}
        >
          {/* Center Glowing Pastel-Violet-to-Cyan Halo + 3D Avatar Bust */}
          <div
            className="relative -mt-12 flex h-52 w-52 items-center justify-center rounded-full p-[3px] shadow-[0_24px_70px_rgba(91,70,246,0.32)] transition-transform duration-200 ease-out sm:h-60 sm:w-60"
            style={{
              background: "linear-gradient(135deg, #b8b5ff 0%, #93c5fd 50%, #99f6e4 100%)",
              transform: `rotateX(${(-tilt.y * 5).toFixed(2)}deg) rotateY(${(tilt.x * 6).toFixed(2)}deg)`,
            }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-full bg-gradient-to-br from-[#c4b5fd] via-[#bae6fd] to-[#a5f3fc]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/connect-avatar-3d.jpg"
                alt="PRINT X friendly 3D studio avatar"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-top select-none"
                draggable={false}
              />
            </div>
          </div>

          {/* TOP-LEFT 3D Tile: WhatsApp */}
          <a
            href={`https://wa.me/${wa}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat on WhatsApp (${phone})`}
            onMouseEnter={() => setActiveLabel(`WhatsApp · ${phone}`)}
            onMouseLeave={() => setActiveLabel(null)}
            className="group absolute left-3 top-6 sm:left-6 sm:top-6"
            style={{
              transform: `translate3d(${(tilt.x * -10).toFixed(1)}px, ${(tilt.y * -8).toFixed(1)}px, 0)`,
              transition: "transform 220ms ease-out",
            }}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-[20px] transition duration-300 group-hover:-translate-y-2 group-hover:scale-110 sm:h-20 sm:w-20 sm:rounded-[24px]"
              style={{
                background: "linear-gradient(145deg, #34d399 0%, #10b981 55%, #047857 100%)",
                boxShadow:
                  "0 18px 34px rgba(16, 185, 129, 0.42), inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -5px 8px rgba(0,0,0,0.3)",
              }}
            >
              <svg viewBox="0 0 32 32" className="h-9 w-9 fill-white drop-shadow-sm sm:h-11 sm:w-11" aria-hidden="true">
                <path d="M16.04 4C9.42 4 4.04 9.38 4.04 16c0 2.12.55 4.18 1.6 6L4 28l6.18-1.62A11.93 11.93 0 0 0 16.04 28C22.66 28 28.04 22.62 28.04 16S22.66 4 16.04 4Zm6.96 16.94c-.29.82-1.72 1.56-2.38 1.66-.61.09-1.39.13-2.24-.14-.52-.17-1.19-.39-2.04-.76-3.58-1.55-5.92-5.17-6.1-5.41-.18-.24-1.46-1.94-1.46-3.7 0-1.76.92-2.62 1.25-2.98.33-.36.72-.45.96-.45.24 0 .48 0 .69.01.22.01.52-.08.81.62.29.7 1 2.45 1.09 2.63.09.18.15.39.03.63-.12.24-.18.39-.36.6-.18.21-.38.47-.54.63-.18.18-.37.38-.16.74.21.36.93 1.53 2 2.48 1.38 1.23 2.54 1.61 2.9 1.79.36.18.57.15.78-.09.21-.24.9-1.05 1.14-1.41.24-.36.48-.3.81-.18.33.12 2.1.99 2.46 1.17.36.18.6.27.69.42.09.15.09.87-.2 1.69Z" />
              </svg>
            </div>
          </a>

          {/* BOTTOM-LEFT 3D Tile: Facebook */}
          <a
            href="/contact"
            aria-label="Connect on Facebook or Contact Studio"
            onMouseEnter={() => setActiveLabel("Facebook · PRINT X ADS.LK")}
            onMouseLeave={() => setActiveLabel(null)}
            className="group absolute bottom-20 left-8 sm:bottom-20 sm:left-14"
            style={{
              transform: `translate3d(${(tilt.x * -7).toFixed(1)}px, ${(tilt.y * -5).toFixed(1)}px, 0)`,
              transition: "transform 220ms ease-out",
            }}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-[20px] transition duration-300 group-hover:-translate-y-2 group-hover:scale-110 sm:h-20 sm:w-20 sm:rounded-[24px]"
              style={{
                background: "linear-gradient(145deg, #60a5fa 0%, #2563eb 55%, #1d4ed8 100%)",
                boxShadow:
                  "0 18px 34px rgba(37, 99, 235, 0.45), inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -5px 8px rgba(0,0,0,0.3)",
              }}
            >
              <svg viewBox="0 0 24 24" className="h-9 w-9 fill-white drop-shadow-sm sm:h-10 sm:w-10" aria-hidden="true">
                <path d="M13.5 21v-8.2h2.75l.41-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13c-.3-.04-1.31-.13-2.49-.13-2.46 0-4.15 1.5-4.15 4.26v2.34H7.35v3.2h2.8V21h3.35Z" />
              </svg>
            </div>
          </a>

          {/* TOP-RIGHT 3D Tile: Instagram */}
          <a
            href="/contact"
            aria-label="Follow PRINT X on Instagram"
            onMouseEnter={() => setActiveLabel("Instagram · @printxads.lk")}
            onMouseLeave={() => setActiveLabel(null)}
            className="group absolute right-3 top-6 sm:right-6 sm:top-6"
            style={{
              transform: `translate3d(${(tilt.x * 10).toFixed(1)}px, ${(tilt.y * -8).toFixed(1)}px, 0)`,
              transition: "transform 220ms ease-out",
            }}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-[20px] transition duration-300 group-hover:-translate-y-2 group-hover:scale-110 sm:h-20 sm:w-20 sm:rounded-[24px]"
              style={{
                background:
                  "radial-gradient(circle at 28% 105%, #fdf497 0%, #fdf497 8%, #fd5949 45%, #d6249f 68%, #285aeb 100%)",
                boxShadow:
                  "0 18px 34px rgba(214, 36, 159, 0.42), inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -5px 8px rgba(0,0,0,0.3)",
              }}
            >
              <svg viewBox="0 0 24 24" className="h-9 w-9 fill-none stroke-white stroke-[2] drop-shadow-sm sm:h-10 sm:w-10" aria-hidden="true">
                <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.3" cy="6.7" r="1" className="fill-white stroke-none" />
              </svg>
            </div>
          </a>

          {/* BOTTOM-RIGHT 3D Tile: Call / Phone (Sleek Dark Obsidian 3D Squircle) */}
          <a
            href={`tel:${phone.replace(/\s+/g, "")}`}
            aria-label={`Call ${phone}`}
            onMouseEnter={() => setActiveLabel(`Call Us · ${phone}`)}
            onMouseLeave={() => setActiveLabel(null)}
            className="group absolute bottom-20 right-8 sm:bottom-20 sm:right-14"
            style={{
              transform: `translate3d(${(tilt.x * 7).toFixed(1)}px, ${(tilt.y * -5).toFixed(1)}px, 0)`,
              transition: "transform 220ms ease-out",
            }}
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-[20px] transition duration-300 group-hover:-translate-y-2 group-hover:scale-110 sm:h-20 sm:w-20 sm:rounded-[24px]"
              style={{
                background: "linear-gradient(145deg, #2d2b40 0%, #171624 55%, #090810 100%)",
                boxShadow:
                  "0 18px 34px rgba(0, 0, 0, 0.6), inset 0 2px 3px rgba(255,255,255,0.28), inset 0 -5px 8px rgba(0,0,0,0.65)",
              }}
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8 fill-white drop-shadow-sm sm:h-9 sm:w-9" aria-hidden="true">
                <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z" />
              </svg>
            </div>
          </a>

          {/* CENTER-FRONT Prominent 3D Tile: Gmail / Email */}
          <a
            href={`mailto:${email}`}
            aria-label={`Email ${email}`}
            onMouseEnter={() => setActiveLabel(`Email · ${email}`)}
            onMouseLeave={() => setActiveLabel(null)}
            className="group absolute bottom-0 left-1/2 -translate-x-1/2"
            style={{
              transform: `translate3d(calc(-50% + ${(tilt.x * 5).toFixed(1)}px), ${(tilt.y * 4).toFixed(1)}px, 0)`,
              transition: "transform 220ms ease-out",
            }}
          >
            <div
              className="flex h-28 w-28 items-center justify-center rounded-[28px] transition duration-300 group-hover:-translate-y-2 group-hover:scale-105 sm:h-32 sm:w-32 sm:rounded-[32px]"
              style={{
                background: "linear-gradient(155deg, #ffffff 0%, #f1f5f9 65%, #cbd5e1 100%)",
                boxShadow:
                  "0 24px 48px rgba(0, 0, 0, 0.55), inset 0 3px 4px rgba(255,255,255,0.95), inset 0 -7px 12px rgba(15,23,42,0.18)",
              }}
            >
              {/* Crisp Gmail-style Red 'M' Envelope Icon */}
              <svg viewBox="0 0 48 36" className="h-14 w-16 sm:h-16 sm:w-20" aria-hidden="true">
                <path
                  d="M4 32V7.5L24 22.5L44 7.5V32"
                  fill="none"
                  stroke="#ea4335"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </a>
        </div>

        {/* Clean Live Contact Readout Pill */}
        <div className="mt-6 h-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 font-mono text-xs text-white/80 backdrop-blur-md transition-all">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5b46f6] shadow-[0_0_8px_#5b46f6]" />
            {activeLabel ?? `${email} · ${phone}`}
          </span>
        </div>
      </div>
    </section>
  );
}
