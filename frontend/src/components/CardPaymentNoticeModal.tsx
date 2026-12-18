"use client";

import { useEffect } from "react";
import { useHomeConfig } from "@/lib/home-config";

interface CardPaymentNoticeModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToBankTransfer?: () => void;
}

/**
 * Attractive 3D maintenance notice modal shown whenever a customer clicks Card Payment.
 * Guides users politely to Bank Transfer or Customer Service via WhatsApp & Email.
 */
export function CardPaymentNoticeModal({
  open,
  onClose,
  onSwitchToBankTransfer,
}: CardPaymentNoticeModalProps) {
  const { shop } = useHomeConfig();
  const wa = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94701434949";
  const phone = shop.phone || "+94 70 143 4949";
  const email = shop.email || "hello@printxads.lk";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const waMessage = encodeURIComponent(
    "Hello PRINT X ADS.LK, I would like assistance completing my order via Bank Transfer.",
  );

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-maint-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-[#121122] text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
      >
        {/* Top Luminous Gradient Bar */}
        <div
          className="h-1 w-full"
          style={{
            background: "linear-gradient(90deg, #5b46f6 0%, #93c5fd 50%, #34d399 100%)",
          }}
        />

        {/* Soft Ambient Glow */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full blur-3xl"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle, rgba(124, 92, 255, 0.28) 0%, rgba(56, 189, 248, 0.12) 55%, transparent 75%)",
          }}
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notice"
          className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs text-white/75 transition hover:bg-white/15 hover:text-white"
        >
          ✕
        </button>

        <div className="relative z-10 px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
          {/* Header with Unique 3D Designer Character */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-2 flex items-center justify-center">
              <div
                className="pointer-events-none absolute h-28 w-28 rounded-full opacity-80 blur-2xl"
                style={{
                  background: "linear-gradient(135deg, rgba(167,153,255,0.45), rgba(103,232,249,0.35))",
                }}
                aria-hidden="true"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/how-it-works-man-3d.png"
                alt="PRINT X 3D Customer Support Character"
                draggable={false}
                className="animate-float-gentle relative z-10 h-36 w-auto select-none object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.55)]"
              />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              Scheduled Maintenance
            </span>

            <h2
              id="card-maint-title"
              className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-[26px]"
              style={{
                background: "linear-gradient(90deg, #a799ff 0%, #93c5fd 55%, #a5f3fc 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Card Payments Temporarily Paused
            </h2>

            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-white/75">
              We have currently stopped accepting card payments due to a maintenance reason.
              Please be kind enough to complete your order via{" "}
              <strong className="text-white">Bank Transfer</strong>, or contact our Customer
              Service team anytime — we&apos;re happy to help!
            </p>
          </div>

          {/* Primary Action: Switch to Bank Transfer */}
          {onSwitchToBankTransfer && (
            <button
              type="button"
              onClick={() => {
                onSwitchToBankTransfer();
                onClose();
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#5b46f6] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-[0_12px_28px_rgba(91,70,246,0.4)] transition hover:bg-[#6d58ff] active:scale-[0.99]"
            >
              Continue with Bank Transfer
              <span aria-hidden="true">→</span>
            </button>
          )}

          {/* Customer Service Contact Tiles (WhatsApp & Mail in matching 3D glossy style) */}
          <div className="mt-5">
            <p className="mb-2.5 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Contact Customer Service
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* WhatsApp 3D Card */}
              <a
                href={`https://wa.me/${wa}?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-400/45 hover:bg-emerald-500/10"
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] transition-transform duration-200 group-hover:scale-105"
                  style={{
                    background: "linear-gradient(145deg, #34d399 0%, #10b981 55%, #047857 100%)",
                    boxShadow:
                      "0 10px 20px rgba(16, 185, 129, 0.32), inset 0 2px 3px rgba(255,255,255,0.5), inset 0 -4px 6px rgba(0,0,0,0.28)",
                  }}
                >
                  <svg viewBox="0 0 32 32" className="h-6 w-6 fill-white" aria-hidden="true">
                    <path d="M16.04 4C9.42 4 4.04 9.38 4.04 16c0 2.12.55 4.18 1.6 6L4 28l6.18-1.62A11.93 11.93 0 0 0 16.04 28C22.66 28 28.04 22.62 28.04 16S22.66 4 16.04 4Zm6.96 16.94c-.29.82-1.72 1.56-2.38 1.66-.61.09-1.39.13-2.24-.14-.52-.17-1.19-.39-2.04-.76-3.58-1.55-5.92-5.17-6.1-5.41-.18-.24-1.46-1.94-1.46-3.7 0-1.76.92-2.62 1.25-2.98.33-.36.72-.45.96-.45.24 0 .48 0 .69.01.22.01.52-.08.81.62.29.7 1 2.45 1.09 2.63.09.18.15.39.03.63-.12.24-.18.39-.36.6-.18.21-.38.47-.54.63-.18.18-.37.38-.16.74.21.36.93 1.53 2 2.48 1.38 1.23 2.54 1.61 2.9 1.79.36.18.57.15.78-.09.21-.24.9-1.05 1.14-1.41.24-.36.48-.3.81-.18.33.12 2.1.99 2.46 1.17.36.18.6.27.69.42.09.15.09.87-.2 1.69Z" />
                  </svg>
                </div>
                <div className="min-w-0 text-left">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                    WhatsApp
                  </p>
                  <p className="truncate text-xs font-semibold text-white">{phone}</p>
                </div>
              </a>

              {/* Gmail / Email 3D Card */}
              <a
                href={`mailto:${email}?subject=${encodeURIComponent("Order Payment Assistance — PRINT X ADS.LK")}`}
                className="group flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-rose-400/45 hover:bg-rose-500/10"
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] transition-transform duration-200 group-hover:scale-105"
                  style={{
                    background: "linear-gradient(155deg, #ffffff 0%, #f1f5f9 65%, #cbd5e1 100%)",
                    boxShadow:
                      "0 10px 20px rgba(0, 0, 0, 0.35), inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -4px 6px rgba(15,23,42,0.16)",
                  }}
                >
                  <svg viewBox="0 0 48 36" className="h-6 w-7" aria-hidden="true">
                    <path
                      d="M4 32V7.5L24 22.5L44 7.5V32"
                      fill="none"
                      stroke="#ea4335"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="min-w-0 text-left">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-rose-300">
                    Email Support
                  </p>
                  <p className="truncate text-xs font-semibold text-white">{email}</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
