"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DEFAULT_NILAME_DATA } from "@/components/NilameInvitation";
import { LuxuryMobileInvitation } from "@/components/LuxuryMobileInvitation";
import { VideoCinemaInvitation, VIDEO_CINEMA_THEMES } from "@/components/VideoCinemaInvitation";
import {
  INVITATION_TEMPLATES,
  type InvitationCategory,
  type InvitationTemplate,
} from "@/data/invitation-templates";
import type { CustomVideoTemplate } from "@/lib/custom-video-templates";
import { SRI_LANKA_HOTELS } from "@/data/sri-lanka-hotels";
import { formatLkr } from "@/lib/format";
import { useHomeConfig } from "@/lib/home-config";
import { loadPlatformState, savePlatformState } from "@/lib/invite-platform-store";
import { syncCachedDataToAccount, useUserAuth } from "@/lib/user-auth";
import { preloadFeaturedInvitationMedia, preloadInvitationTheme } from "@/lib/media-preload";

type StyleFilter = "all" | "cinema" | "interactive" | "arrival";

const CATEGORY_ORDER: InvitationCategory[] = [
  "Signature",
  "Kandyan & Poruwa",
  "Church & Christian",
  "Hindu & Tamil",
  "Muslim (Nikah & Walima)",
  "Homecoming",
  "Parties & Birthdays",
];

function getTemplateVideoSrc(tpl: InvitationTemplate): string | undefined {
  if (tpl.customVideoUrl) return tpl.customVideoUrl;
  if (tpl.cinemaThemeId) {
    return VIDEO_CINEMA_THEMES[tpl.cinemaThemeId]?.videoSrc;
  }
  return undefined;
}

function getTemplateStyleGroup(tpl: InvitationTemplate): Exclude<StyleFilter, "all"> {
  if (getTemplateVideoSrc(tpl)) return "cinema";
  const theme = tpl.cinemaThemeId ? VIDEO_CINEMA_THEMES[tpl.cinemaThemeId] : undefined;
  if (theme?.coverStyle) return "interactive";
  return "arrival";
}

function TemplatePreviewCard({
  tpl,
  onPreview,
  onUse,
}: {
  tpl: InvitationTemplate;
  onPreview: (tpl: InvitationTemplate) => void;
  onUse: (tpl: InvitationTemplate) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const videoSrc = getTemplateVideoSrc(tpl);
  const hasKissToggle = Boolean(
    tpl.customHasKissScene ||
      (tpl.cinemaThemeId && VIDEO_CINEMA_THEMES[tpl.cinemaThemeId]?.hasKissScene),
  );
  const isCustom = tpl.badge === "Custom Video";

  function handleMouseEnter() {
    setIsHovered(true);
    if (tpl.cinemaThemeId) preloadInvitationTheme(tpl.cinemaThemeId);
    const v = videoRef.current;
    if (v) {
      v.play().catch(() => undefined);
    }
  }

  function handleMouseLeave() {
    setIsHovered(false);
    const v = videoRef.current;
    if (v) {
      v.pause();
    }
  }

  return (
    <article
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={() => {
        if (tpl.cinemaThemeId) preloadInvitationTheme(tpl.cinemaThemeId);
      }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#15151c]/90 shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition duration-300 hover:-translate-y-1 hover:border-[#a799ff]/45 hover:shadow-[0_24px_60px_rgba(91,70,246,0.22)]"
    >
      {/* Visual Stage with 9:16 Luxury Phone Mockup */}
      <div
        className="relative flex h-[340px] items-center justify-center overflow-hidden px-6 pt-12 pb-6"
        style={{ background: tpl.bgGradient }}
      >
        {/* Soft radial spotlight */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-500 group-hover:opacity-90"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${tpl.accentHex}44 0%, transparent 68%)`,
          }}
          aria-hidden="true"
        />

        {/* Top Badges */}
        <div className="absolute inset-x-4 top-3.5 z-20 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
              isCustom
                ? "border border-amber-300/40 bg-amber-500/25 text-amber-100"
                : "border border-white/15 bg-black/50 text-white"
            }`}
          >
            {videoSrc && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />}
            {tpl.badge}
          </span>
          <span className="rounded-full border border-white/20 bg-black/55 px-3 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-md">
            {formatLkr(tpl.priceMinor)}
          </span>
        </div>

        {/* 9:16 Phone Frame */}
        <button
          type="button"
          onClick={() => onPreview(tpl)}
          aria-label={`Live preview ${tpl.name}`}
          className="relative z-10 flex h-[262px] w-[150px] flex-col items-center justify-between overflow-hidden rounded-[26px] border-[3px] border-white/25 bg-black p-3 text-center shadow-[0_20px_45px_rgba(0,0,0,0.65)] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04]"
          style={{
            boxShadow: `0 22px 48px rgba(0,0,0,0.65), 0 0 0 1px ${tpl.accentHex}55`,
          }}
        >
          {/* Phone speaker notch */}
          <span
            className="pointer-events-none relative z-20 h-1.5 w-10 rounded-full bg-white/30 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Live Video or Artwork Background */}
          {videoSrc ? (
            <video
              ref={videoRef}
              src={`${videoSrc}#t=1.2`}
              poster={tpl.previewImage}
              muted
              loop
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : tpl.previewImage ? (
            <img
              src={tpl.previewImage}
              alt={tpl.name}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ backgroundColor: tpl.cardBg }}
              aria-hidden="true"
            />
          )}

          {/* Scrim for crisp typography */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/35"
            aria-hidden="true"
          />

          {/* Center Monogram & Names */}
          <div className="relative z-10 my-auto flex flex-col items-center px-1 text-white">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full border bg-black/35 font-display text-[11px] font-bold tracking-wide shadow-lg backdrop-blur-sm"
              style={{ borderColor: tpl.accentHex, color: "#fff8eb" }}
            >
              {tpl.sealSymbol}
            </div>
            <p className="mt-2.5 font-display text-[15px] font-bold leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
              {tpl.defaultNames}
            </p>
            <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.16em] text-white/85">
              {tpl.defaultDate}
            </p>
          </div>

          {/* Bottom Entry Pill */}
          <span
            className="relative z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[8px] font-bold uppercase tracking-wider text-white shadow-md"
            style={{ backgroundColor: tpl.accentHex }}
          >
            {videoSrc ? (isHovered ? "▶ Playing" : "▶ Watch Film") : tpl.entryLabel}
          </span>
        </button>

        {/* Quick Preview Hint */}
        <span className="pointer-events-none absolute bottom-2.5 right-3.5 z-20 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white/80 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
          Tap phone to preview
        </span>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b4a7ff]">
            {tpl.category}
          </p>
          {hasKissToggle && (
            <span className="rounded-full border border-rose-400/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-200">
              Family-Friendly Mode
            </span>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-white">
          {tpl.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/70">
          {tpl.tagline}
        </p>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {tpl.features.map((f) => (
            <span
              key={f}
              className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-white/75"
            >
              {f}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2.5 pt-5">
          <button
            type="button"
            onClick={() => onPreview(tpl)}
            className="flex-1 rounded-full border border-white/20 bg-white/[0.03] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:border-[#a799ff] hover:bg-white/10"
          >
            Live Preview
          </button>
          <button
            type="button"
            onClick={() => onUse(tpl)}
            className="flex-1 rounded-full bg-gradient-to-r from-[#5b46f6] to-[#7c5cff] px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_6px_20px_rgba(91,70,246,0.38)] transition hover:brightness-110"
          >
            Use Template →
          </button>
        </div>
      </div>
    </article>
  );
}

export function InvitationsClient() {
  const router = useRouter();
  const { user } = useUserAuth();
  const { shop } = useHomeConfig();
  const waNumber = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";

  useEffect(() => {
    preloadFeaturedInvitationMedia();
  }, []);

  const [activeCategory, setActiveCategory] = useState<"All" | InvitationCategory>("All");
  const [styleFilter, setStyleFilter] = useState<StyleFilter>("all");
  const [search, setSearch] = useState("");
  const [customVideoTemplates, setCustomVideoTemplates] = useState<InvitationTemplate[]>([]);

  // Live Preview & Onboarding Setup Modals
  const [previewTpl, setPreviewTpl] = useState<InvitationTemplate | null>(null);
  const [previewIncludeKiss, setPreviewIncludeKiss] = useState(false);
  const [setupTpl, setSetupTpl] = useState<InvitationTemplate | null>(null);
  const [setupDate, setSetupDate] = useState("2027-02-18");
  const [setupBride, setSetupBride] = useState("");
  const [setupGroom, setSetupGroom] = useState("");
  const [setupLocation, setSetupLocation] = useState("");
  const [showHotelSuggestions, setShowHotelSuggestions] = useState(false);

  useEffect(() => {
    void fetch("/api/invitations/templates", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { templates?: CustomVideoTemplate[] } | null) => {
        if (!data?.templates?.length) return;
        const mapped: InvitationTemplate[] = data.templates.map((t) => ({
          id: t.id,
          name: t.name,
          tagline: t.tagline,
          category: t.category,
          badge: "Custom Video",
          tier: "signature",
          features: ["9:16 Cinema Video", "Slow-Mo Reveal", "Live Editable", "Background Music"],
          priceMinor: t.priceMinor,
          bgGradient: t.isLight
            ? `linear-gradient(135deg, #2d1e12 0%, ${t.accentHex} 55%, #1a120b 100%)`
            : `linear-gradient(135deg, #0d1629 0%, ${t.accentHex} 55%, #080e1b 100%)`,
          cardBg: t.isLight ? "#fffaf0" : "#181822",
          accentHex: t.accentHex,
          textHex: t.isLight ? "#2f2114" : "#fffaf5",
          sealSymbol: "✦",
          defaultNames: "Kasuni & Shehan",
          defaultDate: "20 · DECEMBER · 2027",
          defaultTime: "09:18 AM · Ceremony",
          defaultVenue: "Shangri-La Colombo",
          defaultStory: t.tagline,
          entryType: "scroll-cinematic",
          entryLabel: "Cinema Video",
          layoutStyle: "video-cinema",
          cinemaThemeId: "luxury-envelope-video",
          previewImage: t.posterUrl,
          customVideoUrl: t.videoUrl,
          customAudioUrl: t.audioUrl,
          customStopAtSec: t.stopAtSec,
          customPlaybackRate: t.playbackRate,
          customHasKissScene: t.hasKissScene,
          customNoKissStopAtSec: t.noKissStopAtSec,
        }));
        setCustomVideoTemplates(mapped);
      })
      .catch(() => undefined);
  }, []);

  const allTemplates = useMemo(
    () => [...customVideoTemplates, ...INVITATION_TEMPLATES],
    [customVideoTemplates],
  );

  // Only show categories that actually contain templates
  const availableCategories = useMemo(() => {
    const present = new Set<string>();
    for (const t of allTemplates) {
      present.add(t.category === "Nikah & Walima" ? "Muslim (Nikah & Walima)" : t.category);
    }
    return ["All", ...CATEGORY_ORDER.filter((c) => present.has(c))] as ("All" | InvitationCategory)[];
  }, [allTemplates]);

  const styleCounts = useMemo(() => {
    const counts = { all: allTemplates.length, cinema: 0, interactive: 0, arrival: 0 };
    for (const t of allTemplates) {
      counts[getTemplateStyleGroup(t)] += 1;
    }
    return counts;
  }, [allTemplates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTemplates.filter((t) => {
      const normalizedCat =
        t.category === "Nikah & Walima" ? "Muslim (Nikah & Walima)" : t.category;
      const catOk = activeCategory === "All" || normalizedCat === activeCategory;
      const styleOk = styleFilter === "all" || getTemplateStyleGroup(t) === styleFilter;
      const textOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.badge.toLowerCase().includes(q);
      return catOk && styleOk && textOk;
    });
  }, [allTemplates, activeCategory, styleFilter, search]);

  const hotelSuggestions = useMemo(() => {
    const q = setupLocation.trim().toLowerCase();
    if (!q) return SRI_LANKA_HOTELS.slice(0, 8);
    return SRI_LANKA_HOTELS.filter(
      (h) => h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [setupLocation]);

  function openPreviewModal(tpl: InvitationTemplate) {
    setPreviewIncludeKiss(false);
    setPreviewTpl(tpl);
  }

  function openSetupModal(tpl: InvitationTemplate) {
    setSetupTpl(tpl);
    const parts = tpl.defaultNames.split("&").map((s) => s.trim());
    setSetupBride(parts[0] || "");
    setSetupGroom(parts[1] || "");
    setSetupDate(tpl.defaultDate.match(/^\d{4}-\d{2}-\d{2}$/) ? tpl.defaultDate : "2027-02-18");
    setSetupLocation(tpl.defaultVenue);
    setShowHotelSuggestions(false);
  }

  function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!setupTpl || !setupBride.trim() || !setupGroom.trim() || !setupLocation.trim()) return;

    const formattedDate = setupDate
      ? new Date(`${setupDate}T09:00:00`)
          .toLocaleDateString("en-GB", {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric",
          })
          .toUpperCase()
      : setupTpl.defaultDate;

    const current = loadPlatformState();
    const matchedHotel = SRI_LANKA_HOTELS.find(
      (h) => h.name.toLowerCase() === setupLocation.trim().toLowerCase(),
    );
    savePlatformState({
      ...current,
      templateId: setupTpl.luxuryThemeId ?? setupTpl.id,
      layoutStyle: setupTpl.layoutStyle ?? "video-cinema",
      entryType: setupTpl.entryType,
      videoCinema: {
        ...current.videoCinema,
        themeId: setupTpl.cinemaThemeId ?? current.videoCinema.themeId,
        customVideoUrl: setupTpl.customVideoUrl,
        customAudioUrl: setupTpl.customAudioUrl,
        customStopAtSec: setupTpl.customStopAtSec,
        customPlaybackRate: setupTpl.customPlaybackRate,
        customHasKissScene: setupTpl.customHasKissScene,
        customNoKissStopAtSec: setupTpl.customNoKissStopAtSec,
      },
      data: {
        ...current.data,
        brideName: setupBride.trim(),
        groomName: setupGroom.trim(),
        dateLabel: formattedDate,
        targetDateIso: setupDate ? `${setupDate}T09:00:00+05:30` : current.data.targetDateIso,
        hotelTitle: setupLocation.trim().toUpperCase(),
        hotelLocation: matchedHotel ? `(${matchedHotel.city})` : "(Sri Lanka)",
        venueText: setupTpl.defaultStory,
        accentColor: setupTpl.accentHex,
        bgFront: setupTpl.cardBg,
      },
    });

    if (user) {
      syncCachedDataToAccount(user.id);
      router.push("/invitations/studio");
    } else {
      router.push("/account?next=/invitations/studio");
    }
  }

  const customWhatsAppUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello ${shop.brandName}! I would like to request a custom cinematic wedding / event e-invitation.`,
  )}`;

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#7c5cff] focus:outline-none";

  return (
    <div className="container-x space-y-16 py-10 md:py-14">
      {/* 1. Feature Highlights + Quick Studio CTA */}
      <section aria-labelledby="tpl-gallery-h">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#b4a7ff]">
              <span className="h-2 w-2 rounded-full bg-[#7c5cff] shadow-[0_0_12px_#7c5cff]" />
              Signature Collection · {allTemplates.length} Live Templates
            </p>
            <h2
              id="tpl-gallery-h"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl"
            >
              Choose Your Cinematic Invitation
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-white/70">
              Hover any cinema card to watch the preview, tap <strong className="text-white">Live Preview</strong> to test the full interactive experience with music, then customize your names, venue, and guest links in our Studio.
            </p>
          </div>
          <Link
            href="/invitations/studio"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5b46f6] to-[#7c5cff] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-[0_10px_28px_rgba(91,70,246,0.4)] transition hover:brightness-110"
          >
            Open Invitation Studio →
          </Link>
        </div>

        {/* Benefit Pills */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "🎬", title: "9:16 Cinema & 3D Reveals", sub: "Slow-mo films, swinging doors & silk drapes" },
            { icon: "💌", title: "Unique Guest Links", sub: "Personal greeting for every invited family" },
            { icon: "📅", title: "Live RSVP & Maps", sub: "Instant WhatsApp share & Google Maps pin" },
            { icon: "✨", title: "Edit Free Anytime", sub: "Customize details live before publishing" },
          ].map((b) => (
            <div
              key={b.title}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 backdrop-blur-sm"
            >
              <span className="text-xl" aria-hidden="true">
                {b.icon}
              </span>
              <div>
                <p className="text-xs font-bold text-white">{b.title}</p>
                <p className="text-[11px] text-white/60">{b.sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Category Pills + Style Filter + Search */}
        <div className="mt-8 space-y-3.5 rounded-3xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {availableCategories.map((c) => {
                const active = c === activeCategory;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setActiveCategory(c)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#5b46f6] text-white shadow-[0_0_18px_rgba(91,70,246,0.45)]"
                        : "border border-white/15 bg-white/5 text-white/75 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <div className="relative w-full sm:w-64">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                aria-label="Search invitation templates"
                className="w-full rounded-full border border-white/15 bg-black/35 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#7c5cff] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/50">
                Style:
              </span>
              {(
                [
                  ["all", `All (${styleCounts.all})`],
                  ["cinema", `Cinema Videos (${styleCounts.cinema})`],
                  ["interactive", `Interactive Reveals (${styleCounts.interactive})`],
                  ["arrival", `Arrival Films (${styleCounts.arrival})`],
                ] as const
              ).map(([sKey, sLabel]) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setStyleFilter(sKey)}
                  className={`rounded-full px-3.5 py-1 font-medium transition ${
                    styleFilter === sKey
                      ? "bg-white text-[#141418] shadow-sm"
                      : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {sLabel}
                </button>
              ))}
            </div>
            <p className="font-mono text-[11px] text-white/50">
              Showing {filtered.length} of {allTemplates.length}
            </p>
          </div>
        </div>

        {/* Templates Grid */}
        {filtered.length > 0 ? (
          <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tpl) => (
              <TemplatePreviewCard
                key={tpl.id}
                tpl={tpl}
                onPreview={openPreviewModal}
                onUse={openSetupModal}
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-12 text-center">
            <p className="font-display text-xl font-bold text-white">No templates match your filter</p>
            <p className="mt-1 text-sm text-white/60">
              Try clearing your search or switching back to all styles.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("All");
                setStyleFilter("all");
                setSearch("");
              }}
              className="mt-5 rounded-full bg-[#5b46f6] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#4f3df5]"
            >
              Show All Templates
            </button>
          </div>
        )}
      </section>

      {/* 2. Simple 3-Step Flow + Custom Request Banner */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#191826] via-[#15151e] to-[#111118] p-7 md:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-center">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2dd4bf]">
              Ready in Minutes
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white md:text-3xl">
              How Your Digital Invitation Works
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { n: "01", t: "Pick & Preview", d: "Test any cinema video or 3D reveal live on your phone." },
                { n: "02", t: "Customize in Studio", d: "Edit names, Nakath times, venue map, and add your guest list." },
                { n: "03", t: "Share via WhatsApp", d: "Send personalized guest links and track RSVPs in real time." },
              ].map((step) => (
                <div
                  key={step.n}
                  className="rounded-2xl border border-white/10 bg-black/25 p-4"
                >
                  <span className="font-mono text-xs font-bold text-[#a799ff]">{step.n}</span>
                  <h3 className="mt-1.5 text-sm font-bold text-white">{step.t}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/65">{step.d}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#5b46f6]/35 bg-[#5b46f6]/10 p-6">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c7bdff]">
              Bespoke Design Service
            </p>
            <h3 className="mt-1.5 font-display text-xl font-bold text-white">
              Want a Custom Couple Film?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              Send us your pre-shoot video, song choice, or theme idea and our studio will craft a one-of-a-kind invitation exclusively for your wedding.
            </p>
            <a
              href={customWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-[#25D366] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#0b1f13] shadow-lg transition hover:brightness-105"
            >
              Chat on WhatsApp →
            </a>
          </div>
        </div>
      </section>

      {/* LIVE PREVIEW MODAL */}
      {previewTpl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setPreviewTpl(null)}
        >
          <div
            className="relative flex w-full max-w-md flex-col items-center rounded-3xl border border-white/15 bg-[#16161c] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex w-full items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#a799ff]">
                  Live Preview · {previewTpl.entryLabel}
                </p>
                <h3 className="font-display text-xl font-bold text-white">{previewTpl.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <div className="w-full max-w-[330px] space-y-2.5">
              {(previewTpl.customHasKissScene ||
                (previewTpl.cinemaThemeId &&
                  VIDEO_CINEMA_THEMES[previewTpl.cinemaThemeId]?.hasKissScene)) && (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-100">
                  <input
                    type="checkbox"
                    checked={previewIncludeKiss}
                    onChange={(e) => setPreviewIncludeKiss(e.target.checked)}
                  />
                  Include romantic kiss scene (off by default)
                </label>
              )}

              {previewTpl.layoutStyle === "luxury-mobile" ? (
                <LuxuryMobileInvitation
                  data={{
                    ...DEFAULT_NILAME_DATA,
                    brideName: previewTpl.defaultNames.split("&")[0]?.trim() || previewTpl.defaultNames,
                    groomName: previewTpl.defaultNames.split("&")[1]?.trim() || "Celebration",
                    dateLabel: previewTpl.defaultDate,
                    timeText: previewTpl.defaultTime,
                    hotelTitle: previewTpl.defaultVenue.toUpperCase(),
                    venueText: previewTpl.defaultStory,
                  }}
                  themeId={previewTpl.luxuryThemeId ?? "royal-navy"}
                  compact
                />
              ) : (
                <VideoCinemaInvitation
                  key={`modal-cinema-${previewTpl.id}-${previewIncludeKiss}`}
                  data={{
                    ...DEFAULT_NILAME_DATA,
                    brideName: previewTpl.defaultNames.split("&")[0]?.trim() || previewTpl.defaultNames,
                    groomName: previewTpl.defaultNames.split("&")[1]?.trim() || "Celebration",
                    dateLabel: previewTpl.defaultDate,
                    timeText: previewTpl.defaultTime,
                    hotelTitle: previewTpl.defaultVenue.toUpperCase(),
                    venueText: previewTpl.defaultStory,
                  }}
                  themeId={previewTpl.cinemaThemeId ?? "luxury-envelope-video"}
                  config={
                    previewTpl.customVideoUrl || previewIncludeKiss
                      ? {
                          includeKissScene: previewIncludeKiss,
                          customVideoUrl: previewTpl.customVideoUrl,
                          customAudioUrl: previewTpl.customAudioUrl,
                          customStopAtSec: previewTpl.customStopAtSec,
                          customPlaybackRate: previewTpl.customPlaybackRate,
                          customHasKissScene: previewTpl.customHasKissScene,
                          customNoKissStopAtSec: previewTpl.customNoKissStopAtSec,
                        }
                      : undefined
                  }
                  compact
                  autoPlayMusic
                />
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const t = previewTpl;
                setPreviewTpl(null);
                openSetupModal(t);
              }}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#5b46f6] to-[#7c5cff] py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg transition hover:brightness-110"
            >
              Use This Template ({formatLkr(previewTpl.priceMinor)}) →
            </button>
          </div>
        </div>
      )}

      {/* ONBOARDING SETUP MODAL (Wedding Date, Bride & Groom Names, Sri Lankan Hotel Autocomplete) */}
      {setupTpl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setSetupTpl(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#1b1b22] p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#a799ff]">
                  Step 1 of 2 · {setupTpl.name}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  Enter Your Event Details
                </h3>
                <p className="mt-1 text-xs text-white/65">
                  We&apos;ll pre-fill your Invitation Studio with this template and your details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSetupTpl(null)}
                className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                    Bride / Host 1 Name
                  </label>
                  <input
                    type="text"
                    required
                    value={setupBride}
                    onChange={(e) => setSetupBride(e.target.value)}
                    placeholder="e.g., Senuri"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                    Groom / Host 2 Name
                  </label>
                  <input
                    type="text"
                    required
                    value={setupGroom}
                    onChange={(e) => setSetupGroom(e.target.value)}
                    placeholder="e.g., Senura"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Event Date
                </label>
                <input
                  type="date"
                  required
                  value={setupDate}
                  onChange={(e) => setSetupDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="relative">
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Venue / Sri Lankan Hotel
                </label>
                <input
                  type="text"
                  required
                  value={setupLocation}
                  onFocus={() => setShowHotelSuggestions(true)}
                  onChange={(e) => {
                    setSetupLocation(e.target.value);
                    setShowHotelSuggestions(true);
                  }}
                  placeholder="Type a Sri Lankan hotel or enter your custom venue..."
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-white/45">
                  Pick a suggested Sri Lankan hotel below or type any custom venue name.
                </p>

                {showHotelSuggestions && hotelSuggestions.length > 0 && (
                  <div className="mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-white/15 bg-[#121216] p-1 shadow-xl">
                    {hotelSuggestions.map((h) => (
                      <button
                        key={`${h.name}-${h.city}`}
                        type="button"
                        onClick={() => {
                          setSetupLocation(h.name);
                          setShowHotelSuggestions(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white/85 hover:bg-[#5b46f6]/30"
                      >
                        <span className="font-medium">{h.name}</span>
                        <span className="text-[10px] text-white/50">{h.city}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full rounded-full bg-gradient-to-r from-[#5b46f6] to-[#7c5cff] py-3.5 text-xs font-bold uppercase tracking-widest text-white shadow-lg transition hover:brightness-110"
                >
                  {user ? "Continue to Invitation Studio →" : "Continue & Sign In to Edit →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
