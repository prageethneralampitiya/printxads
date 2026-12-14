"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DEFAULT_NILAME_DATA,
  NilameInvitation,
  type NilameInviteData,
} from "@/components/NilameInvitation";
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
import {
  DEFAULT_VIDEO_CINEMA_CONFIG,
  loadPlatformState,
  savePlatformState,
  type VideoCinemaConfig,
} from "@/lib/invite-platform-store";
import { syncCachedDataToAccount, useUserAuth } from "@/lib/user-auth";
import { preloadFeaturedInvitationMedia, preloadInvitationTheme } from "@/lib/media-preload";

const CATEGORIES: ("All" | InvitationCategory)[] = [
  "All",
  "Kandyan & Poruwa",
  "Church & Christian",
  "Hindu & Tamil",
  "Muslim (Nikah & Walima)",
  "Homecoming",
  "Parties & Birthdays",
  "Signature",
];

const THEME_PRESETS = [
  { id: "ivory-nilame", label: "Ivory Nilame", bgFront: "#f4ecee", bgDetails: "#fbf9f6", accent: "#ce2b59", gold: "#dfb163" },
  { id: "kandyan-gold", label: "Kandyan Gold", bgFront: "#f7efe4", bgDetails: "#fdfaf4", accent: "#8b1e2f", gold: "#c99a49" },
  { id: "emerald-nikah", label: "Emerald Silk", bgFront: "#edf5f1", bgDetails: "#f7fbf9", accent: "#0f5c45", gold: "#d4af37" },
  { id: "party-violet", label: "Violet Celebration", bgFront: "#f1effd", bgDetails: "#faf9ff", accent: "#5b46f6", gold: "#d97706" },
];

export function InvitationsClient() {
  const router = useRouter();
  const { user } = useUserAuth();

  useEffect(() => {
    preloadFeaturedInvitationMedia();
  }, []);
  const { shop } = useHomeConfig();
  const waNumber = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";

  const [activeCategory, setActiveCategory] = useState<"All" | InvitationCategory>("All");
  const [tierFilter, setTierFilter] = useState<"all" | "standard" | "signature">("all");
  const [search, setSearch] = useState("");
  const [customVideoTemplates, setCustomVideoTemplates] = useState<InvitationTemplate[]>([]);
  const [selected, setSelected] = useState<InvitationTemplate>(INVITATION_TEMPLATES[0]!);
  const [inviteData, setInviteData] = useState<NilameInviteData>(DEFAULT_NILAME_DATA);
  const [cinemaConfig, setCinemaConfig] = useState<VideoCinemaConfig>(DEFAULT_VIDEO_CINEMA_CONFIG);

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

  // Live Preview & Onboarding Setup Modals
  const [previewTpl, setPreviewTpl] = useState<InvitationTemplate | null>(null);
  const [previewIncludeKiss, setPreviewIncludeKiss] = useState(false);
  const [setupTpl, setSetupTpl] = useState<InvitationTemplate | null>(null);
  const [setupDate, setSetupDate] = useState("2027-02-18");
  const [setupBride, setSetupBride] = useState("");
  const [setupGroom, setSetupGroom] = useState("");
  const [setupLocation, setSetupLocation] = useState("");
  const [showHotelSuggestions, setShowHotelSuggestions] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTemplates.filter((t) => {
      const catOk =
        activeCategory === "All" ||
        t.category === activeCategory ||
        (activeCategory === "Muslim (Nikah & Walima)" && t.category === "Nikah & Walima");
      const tierOk = tierFilter === "all" || t.tier === tierFilter;
      const textOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catOk && tierOk && textOk;
    });
  }, [allTemplates, activeCategory, tierFilter, search]);

  const hotelSuggestions = useMemo(() => {
    const q = setupLocation.trim().toLowerCase();
    if (!q) return SRI_LANKA_HOTELS.slice(0, 8);
    return SRI_LANKA_HOTELS.filter(
      (h) => h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [setupLocation]);

  function openSetupModal(tpl: InvitationTemplate) {
    setSetupTpl(tpl);
    setSelected(tpl);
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
      ? new Date(`${setupDate}T09:00:00`).toLocaleDateString("en-GB", {
          weekday: "long",
          day: "2-digit",
          month: "long",
          year: "numeric",
        }).toUpperCase()
      : setupTpl.defaultDate;

    const current = loadPlatformState();
    const matchedHotel = SRI_LANKA_HOTELS.find(
      (h) => h.name.toLowerCase() === setupLocation.trim().toLowerCase(),
    );
    savePlatformState({
      ...current,
      templateId: setupTpl.luxuryThemeId ?? setupTpl.id,
      layoutStyle: setupTpl.layoutStyle ?? "classic",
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

  function selectTemplate(tpl: InvitationTemplate) {
    setSelected(tpl);
    const parts = tpl.defaultNames.split("&").map((s) => s.trim());
    setInviteData((prev) => ({
      ...prev,
      brideName: parts[0] || tpl.defaultNames,
      groomName: parts[1] || "Celebration",
      dateLabel: tpl.defaultDate,
      timeText: tpl.defaultTime,
      hotelTitle: tpl.defaultVenue.toUpperCase(),
      venueText: tpl.defaultStory,
      accentColor: tpl.accentHex,
    }));
    document.getElementById("invitation-designer")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleCharUpload(file: File | undefined, side: "left" | "right") {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setInviteData((prev) =>
          side === "left"
            ? { ...prev, leftCharImg: reader.result as string }
            : { ...prev, rightCharImg: reader.result as string },
        );
      }
    };
    reader.readAsDataURL(file);
  }

  function buildWhatsAppOrderUrl(): string {
    const lines = [
      `Hello ${shop.brandName}! I would like to order a custom Interactive E-Invitation:`,
      `*Template:* ${selected.name} (${selected.category})`,
      `*Price:* ${formatLkr(selected.priceMinor)}`,
      `*Greeting:* ${inviteData.greeting}`,
      `*Couple / Hosts:* ${inviteData.brideName} & ${inviteData.groomName}`,
      `*Date:* ${inviteData.dateLabel}`,
      `*Time:* ${inviteData.timeText}`,
      `*Venue:* ${inviteData.hotelTitle} · ${inviteData.hotelSubtitle} ${inviteData.hotelLocation}`,
      `*Map:* ${inviteData.mapUrl}`,
    ];
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-white/15 bg-black/30 px-3.5 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none";

  return (
    <div className="container-x space-y-20 py-12">
      {/* 1. Template Gallery Section */}
      <section aria-labelledby="tpl-gallery-h">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#a799ff]">
              Interactive Slide-to-Unite Templates
            </p>
            <h2 id="tpl-gallery-h" className="mt-1 font-display text-3xl font-bold text-white">
              Choose a Wedding or Party Template
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/invitations/studio"
              className="rounded-full bg-[#5b46f6] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-[#4f3df5]"
            >
              Open Full Edit Platform →
            </Link>
            <Link
              href="/i/demo"
              className="rounded-full border border-[#6d4aff] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#5b46f6]"
            >
              Open Fullscreen Ivory Nilame Demo ↗
            </Link>
          </div>
        </div>

        {/* Category Pills + Tier Filter + Search */}
        <div className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const active = c === activeCategory;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setActiveCategory(c)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#5b46f6] text-white shadow-[0_0_16px_rgba(91,70,246,0.4)]"
                        : "border border-white/15 bg-white/5 text-white/70 hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              aria-label="Search invitation templates"
              className="w-full rounded-full border border-white/15 bg-black/30 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#5b46f6] focus:outline-none sm:w-60"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs">
            <span className="text-white/50">Tier:</span>
            {(
              [
                ["all", `All (${INVITATION_TEMPLATES.length})`],
                ["standard", "Standard · From Rs. 5,000"],
                ["signature", "Signature · Rs. 20,000"],
              ] as const
            ).map(([tKey, tLabel]) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setTierFilter(tKey)}
                className={`rounded-full px-3 py-1 font-medium transition ${
                  tierFilter === tKey
                    ? "bg-white text-[#161618]"
                    : "bg-white/5 text-white/70 hover:text-white"
                }`}
              >
                {tLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Templates Grid */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isSelected = tpl.id === selected.id;
            return (
              <div
                key={tpl.id}
                onMouseEnter={() => {
                  if (tpl.cinemaThemeId) preloadInvitationTheme(tpl.cinemaThemeId);
                }}
                onFocus={() => {
                  if (tpl.cinemaThemeId) preloadInvitationTheme(tpl.cinemaThemeId);
                }}
                className={`glass-panel glow-card flex flex-col overflow-hidden rounded-2xl transition ${
                  isSelected ? "ring-2 ring-[#5b46f6]" : ""
                }`}
              >
                <div
                  className="relative flex h-56 items-center justify-center p-6"
                  style={{ background: tpl.bgGradient }}
                >
                  <span className="absolute left-3 top-3 rounded-full bg-black/50 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur">
                    {tpl.badge}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-[#5b46f6]/85 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur">
                    {tpl.entryLabel}
                  </span>
                  <div
                    className="relative flex h-40 w-36 flex-col items-center justify-center overflow-hidden rounded-lg border p-3 text-center shadow-2xl transition-transform duration-300 hover:scale-105"
                    style={{
                      backgroundColor: tpl.cardBg,
                      borderColor: tpl.accentHex,
                      color: tpl.previewImage ? "#ffffff" : tpl.textHex,
                    }}
                  >
                    {tpl.previewImage && (
                      <>
                        <img
                          src={tpl.previewImage}
                          alt={tpl.name}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/25" />
                      </>
                    )}
                    <div
                      className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border font-display text-xs font-bold backdrop-blur-sm"
                      style={{ borderColor: tpl.accentHex, color: tpl.previewImage ? "#ffffff" : tpl.accentHex }}
                    >
                      {tpl.sealSymbol}
                    </div>
                    <p className="relative z-10 mt-2 font-display text-sm font-bold leading-tight">{tpl.defaultNames}</p>
                    <p className="relative z-10 mt-1 text-[9px] opacity-85">{tpl.defaultDate}</p>
                    <span
                      className="relative z-10 mt-3 rounded-full px-2.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: tpl.accentHex }}
                    >
                      {tpl.entryLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#a799ff]">
                      {tpl.category}
                    </p>
                    <span className="text-xs font-bold text-white">
                      {tpl.tier === "signature" ? formatLkr(tpl.priceMinor) : `From ${formatLkr(tpl.priceMinor)}`}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">{tpl.name}</h3>
                  <p className="mt-1 text-xs text-white/70">{tpl.tagline}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {tpl.features.map((f) => (
                      <span
                        key={f}
                        className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-white/75"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={() => setPreviewTpl(tpl)}
                      className="flex-1 rounded-full border border-white/20 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:border-[#5b46f6] hover:bg-white/5"
                    >
                      Live preview
                    </button>
                    <button
                      type="button"
                      onClick={() => openSetupModal(tpl)}
                      className="flex-1 rounded-full bg-[#5b46f6] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[#4f3df5]"
                    >
                      {tpl.tier === "signature" ? "Request design" : "Use this design"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Interactive Ivory-Nilame Style Designer & Live Preview */}
      <section
        id="invitation-designer"
        className="scroll-mt-24 rounded-3xl border border-white/10 bg-[#14141a] p-6 shadow-2xl md:p-10"
        aria-labelledby="designer-h"
      >
        <div className="border-b border-white/10 pb-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#2dd4bf]">
            Live Interactive Designer
          </p>
          <h2 id="designer-h" className="mt-1 font-display text-3xl font-bold text-white">
            Design Your E-Invitation ({selected.name})
          </h2>
          <p className="mt-1 text-sm text-white/70">
            Edit any text or upload custom couple/party characters, then drag the slider inside the preview phone to experience the cloud transition and inner invitation page.
          </p>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Editor Controls */}
          <div className="space-y-4">
            {/* Theme Presets */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                Color Theme Preset
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {THEME_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setInviteData((prev) => ({
                        ...prev,
                        bgFront: p.bgFront,
                        bgDetails: p.bgDetails,
                        accentColor: p.accent,
                        goldColor: p.gold,
                      }))
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white hover:border-white/40"
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.accent }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Front Greeting (Sinhala / English / Tamil)
                </label>
                <input
                  value={inviteData.greeting}
                  onChange={(e) => setInviteData({ ...inviteData, greeting: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Date Display Label
                </label>
                <input
                  value={inviteData.dateLabel}
                  onChange={(e) => setInviteData({ ...inviteData, dateLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Bride / Host 1 Name
                </label>
                <input
                  value={inviteData.brideName}
                  onChange={(e) => setInviteData({ ...inviteData, brideName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Groom / Host 2 Name
                </label>
                <input
                  value={inviteData.groomName}
                  onChange={(e) => setInviteData({ ...inviteData, groomName: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Bride&apos;s Parents / Subtitle
                </label>
                <input
                  value={inviteData.brideParents}
                  onChange={(e) => setInviteData({ ...inviteData, brideParents: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Groom&apos;s Parents / Subtitle
                </label>
                <input
                  value={inviteData.groomParents}
                  onChange={(e) => setInviteData({ ...inviteData, groomParents: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Time / Nakath
                </label>
                <input
                  value={inviteData.timeText}
                  onChange={(e) => setInviteData({ ...inviteData, timeText: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Slider Prompt
                </label>
                <input
                  value={inviteData.sliderLabel}
                  onChange={(e) => setInviteData({ ...inviteData, sliderLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Hotel / Venue Name
                </label>
                <input
                  value={inviteData.hotelTitle}
                  onChange={(e) => setInviteData({ ...inviteData, hotelTitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Hall / Ballroom
                </label>
                <input
                  value={inviteData.hotelSubtitle}
                  onChange={(e) => setInviteData({ ...inviteData, hotelSubtitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  City / Location
                </label>
                <input
                  value={inviteData.hotelLocation}
                  onChange={(e) => setInviteData({ ...inviteData, hotelLocation: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                Google Maps Link
              </label>
              <input
                value={inviteData.mapUrl}
                onChange={(e) => setInviteData({ ...inviteData, mapUrl: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Custom Left Character Image (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCharUpload(e.target.files?.[0], "left")}
                  className="mt-1.5 block w-full rounded-lg border border-white/15 bg-black/30 p-2 text-xs text-white/80 file:mr-2 file:rounded-full file:border-0 file:bg-[#5b46f6] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Custom Right Character Image (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCharUpload(e.target.files?.[0], "right")}
                  className="mt-1.5 block w-full rounded-lg border border-white/15 bg-black/30 p-2 text-xs text-white/80 file:mr-2 file:rounded-full file:border-0 file:bg-[#5b46f6] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>
            </div>

            {/* Video Cinema Details (built-in animation & video — customer only edits details) */}
            {selected.layoutStyle === "video-cinema" && (
              <div className="space-y-4 rounded-2xl border border-[#dfb163]/35 bg-[#dfb163]/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#dfb163]">
                    🎬 Built-in Animated Video Template Details
                  </p>
                  <span className="text-[10px] text-white/60">Video &amp; music built in</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                      Guest Greeting
                    </label>
                    <input
                      value={cinemaConfig.guestGreeting}
                      onChange={(e) => setCinemaConfig({ ...cinemaConfig, guestGreeting: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                      Wax Seal Prompt
                    </label>
                    <input
                      value={cinemaConfig.sealPrompt}
                      onChange={(e) => setCinemaConfig({ ...cinemaConfig, sealPrompt: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                      Ceremony Time
                    </label>
                    <input
                      value={cinemaConfig.ceremonyTime}
                      onChange={(e) => setCinemaConfig({ ...cinemaConfig, ceremonyTime: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                      Reception Time
                    </label>
                    <input
                      value={cinemaConfig.receptionTime}
                      onChange={(e) => setCinemaConfig({ ...cinemaConfig, receptionTime: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1 text-xs text-white/80">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={cinemaConfig.enableScratchDate}
                      onChange={(e) => setCinemaConfig({ ...cinemaConfig, enableScratchDate: e.target.checked })}
                    />
                    Scratch-to-Reveal Date
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={cinemaConfig.enablePetals}
                      onChange={(e) => setCinemaConfig({ ...cinemaConfig, enablePetals: e.target.checked })}
                    />
                    Floating Ambient Petals
                  </label>
                  {(VIDEO_CINEMA_THEMES[cinemaConfig.themeId]?.hasKissScene ||
                    Boolean(cinemaConfig.customHasKissScene)) && (
                    <label className="inline-flex items-center gap-2 rounded-md border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-rose-100">
                      <input
                        type="checkbox"
                        checked={Boolean(cinemaConfig.includeKissScene)}
                        onChange={(e) =>
                          setCinemaConfig({ ...cinemaConfig, includeKissScene: e.target.checked })
                        }
                      />
                      Include romantic kiss scene (off by default)
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* Publish & Order CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#5b46f6]/35 bg-[#5b46f6]/10 p-5">
              <div>
                <p className="text-xs text-white/65">One-time template &amp; guest link setup</p>
                <p className="text-xl font-bold text-white">{formatLkr(selected.priceMinor)}</p>
              </div>
              <a
                href={buildWhatsAppOrderUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#25D366] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#0b1f13] shadow-lg transition hover:brightness-105"
              >
                Publish &amp; Order via WhatsApp →
              </a>
            </div>
          </div>

          {/* Live Interactive Invitation Preview */}
          <div className="flex flex-col items-center">
            <p className="mb-3 text-xs font-mono uppercase tracking-wider text-[#a799ff]">
              Interactive Preview · {selected.entryLabel}
            </p>
            <div className="w-full max-w-[340px]">
              {selected.layoutStyle === "video-cinema" ? (
                <VideoCinemaInvitation
                  key={`designer-cinema-${selected.id}`}
                  data={inviteData}
                  config={cinemaConfig}
                  themeId={selected.cinemaThemeId ?? cinemaConfig.themeId}
                  compact
                />
              ) : selected.layoutStyle === "luxury-mobile" ? (
                <LuxuryMobileInvitation
                  data={inviteData}
                  themeId={selected.luxuryThemeId ?? "royal-navy"}
                  compact
                />
              ) : (
                <NilameInvitation data={inviteData} compact entryType={selected.entryType} />
              )}
            </div>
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
            className="relative flex w-full max-w-md flex-col items-center rounded-3xl border border-white/15 bg-[#161618] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex w-full items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#a799ff]">
                  Live Preview · {previewTpl.entryLabel}
                </p>
                <h3 className="font-display text-xl font-bold text-white">{previewTpl.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/80 hover:text-white"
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
              {previewTpl.layoutStyle === "video-cinema" ? (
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
              ) : previewTpl.layoutStyle === "luxury-mobile" ? (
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
                <NilameInvitation
                  data={{
                    ...DEFAULT_NILAME_DATA,
                    brideName: previewTpl.defaultNames.split("&")[0]?.trim() || previewTpl.defaultNames,
                    groomName: previewTpl.defaultNames.split("&")[1]?.trim() || "Celebration",
                    dateLabel: previewTpl.defaultDate,
                    timeText: previewTpl.defaultTime,
                    hotelTitle: previewTpl.defaultVenue.toUpperCase(),
                    venueText: previewTpl.defaultStory,
                    accentColor: previewTpl.accentHex,
                  }}
                  compact
                  entryType={previewTpl.entryType}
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
              className="mt-5 w-full rounded-full bg-[#5b46f6] py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#4f3df5]"
            >
              {previewTpl.tier === "signature" ? "Request this design →" : "Use this design →"}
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
            className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#1b1b20] p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#a799ff]">
                  Step 1 of 2 · {setupTpl.name}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  Enter Your Wedding Details
                </h3>
                <p className="mt-1 text-xs text-white/65">
                  We&apos;ll pre-fill your invitation editor with these details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSetupTpl(null)}
                className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/75 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                    Bride&apos;s Name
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
                    Groom&apos;s Name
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
                  Wedding Date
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
                  Wedding Location / Sri Lankan Hotel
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
                  className="w-full rounded-full bg-[#5b46f6] py-3.5 text-xs font-bold uppercase tracking-widest text-white shadow-lg transition hover:bg-[#4f3df5]"
                >
                  {user ? "Continue to Invitation Editor →" : "Continue & Create Account to Edit →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
