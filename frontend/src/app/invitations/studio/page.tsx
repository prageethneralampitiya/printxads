"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NilameInvitation, type InvitationEntryType } from "@/components/NilameInvitation";
import { LuxuryMobileInvitation } from "@/components/LuxuryMobileInvitation";
import { VideoCinemaInvitation, VIDEO_CINEMA_THEMES } from "@/components/VideoCinemaInvitation";
import { formatLkr } from "@/lib/format";
import { useHomeConfig } from "@/lib/home-config";
import {
  getTemplateFeeMinor,
  PLATFORM_TEMPLATES,
  type GuestInviteType,
  type InvitationLayoutStyle,
  type SectionKey,
  type VideoCinemaThemeId,
  useInvitePlatform,
} from "@/lib/invite-platform-store";
import { normalizeWhatsAppPhone } from "@/lib/events-r2";
import { syncCachedDataToAccount, useUserAuth } from "@/lib/user-auth";
import { uploadMediaFile } from "@/lib/storage-client";
import type { CustomVideoTemplate } from "@/lib/custom-video-templates";

type NavView = "overview" | "edit" | "guests" | "rsvp" | "tasks" | "budget";

export default function InvitationStudioPlatformPage() {
  const { state, setState } = useInvitePlatform();
  const { user, hydrated } = useUserAuth();
  const { shop } = useHomeConfig();
  const waNumber = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";

  useEffect(() => {
    if (user) {
      syncCachedDataToAccount(user.id);
    }
  }, [user, state]);

  const [view, setView] = useState<NavView>("edit");
  const [expanded, setExpanded] = useState<SectionKey | null>("hero");
  const [previewKey, setPreviewKey] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [customVideos, setCustomVideos] = useState<CustomVideoTemplate[]>([]);
  const [uploadingCustomMedia, setUploadingCustomMedia] = useState<"" | "video" | "audio">("");
  const [showOwnMediaUpload, setShowOwnMediaUpload] = useState(false);

  useEffect(() => {
    void fetch("/api/invitations/templates", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { templates?: CustomVideoTemplate[] } | null) => {
        if (data?.templates) setCustomVideos(data.templates);
      })
      .catch(() => undefined);
  }, []);

  // Guest form state
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestPhone, setNewGuestPhone] = useState("");
  const [newGuestInviteType, setNewGuestInviteType] = useState<GuestInviteType>("COUPLE");
  const [newGuestParty, setNewGuestParty] = useState("2");
  const [newGuestTable, setNewGuestTable] = useState("Table 1");
  const [bulkGuestText, setBulkGuestText] = useState("");
  const [previewGuestId, setPreviewGuestId] = useState<string>("");

  // Template Fee Payment Gate state
  const [invBuyerName, setInvBuyerName] = useState("");
  const [invBuyerEmail, setInvBuyerEmail] = useState("");
  const [invBuyerPhone, setInvBuyerPhone] = useState("");
  const [invPayMethod, setInvPayMethod] = useState<"CARD_SANDBOX" | "BANK_TRANSFER">("CARD_SANDBOX");
  const [invReceiptUrl, setInvReceiptUrl] = useState("");
  const [invUploadingReceipt, setInvUploadingReceipt] = useState(false);
  const [invPayBusy, setInvPayBusy] = useState(false);
  const [invPayError, setInvPayError] = useState("");

  const templateFeeMinor = getTemplateFeeMinor(state.templateId);
  const isPaid = state.paymentStatus === "CONFIRMED" && Boolean(state.publishedSlug);
  const isWaitingBank = state.paymentStatus === "WAITING_CONFIRMATION";

  // Task & Budget form state
  const [newTask, setNewTask] = useState("");
  const [newBudgetItem, setNewBudgetItem] = useState("");
  const [newBudgetEst, setNewBudgetEst] = useState("");

  const daysUntil = Math.max(
    0,
    Math.ceil((new Date(state.data.targetDateIso).getTime() - Date.now()) / 86_400_000),
  );

  const enabledSections = state.sections.reduce<Record<string, boolean>>((acc, s) => {
    acc[s.id] = s.enabled;
    return acc;
  }, {});

  function handleTemplateChange(tplId: string) {
    const custom = customVideos.find((v) => v.id === tplId);
    if (custom) {
      setState({
        ...state,
        templateId: custom.id,
        layoutStyle: "video-cinema",
        entryType: "scroll-cinematic",
        videoCinema: {
          ...state.videoCinema,
          themeId: "luxury-envelope-video",
          customVideoUrl: custom.videoUrl,
          customAudioUrl: custom.audioUrl,
          customStopAtSec: custom.stopAtSec,
          customPlaybackRate: custom.playbackRate,
          customHasKissScene: custom.hasKissScene,
          customNoKissStopAtSec: custom.noKissStopAtSec,
        },
        data: {
          ...state.data,
          accentColor: custom.accentHex,
          goldColor: custom.accentHex,
        },
      });
      setPreviewKey((k) => k + 1);
      return;
    }

    const tpl = PLATFORM_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setState({
      ...state,
      templateId: tplId,
      layoutStyle: tpl.layoutStyle,
      entryType: tpl.entryType,
      videoCinema: {
        ...state.videoCinema,
        themeId: ("cinemaThemeId" in tpl && tpl.cinemaThemeId) ? tpl.cinemaThemeId : state.videoCinema.themeId,
        customVideoUrl: undefined,
        customAudioUrl: undefined,
        customStopAtSec: undefined,
        customPlaybackRate: undefined,
        customHasKissScene: undefined,
        customNoKissStopAtSec: undefined,
      },
      data: {
        ...state.data,
        bgFront: tpl.bgFront,
        bgDetails: tpl.bgDetails,
        accentColor: tpl.accent,
        goldColor: tpl.gold,
      },
    });
  }

  function toggleSection(id: SectionKey) {
    setState({
      ...state,
      sections: state.sections.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    });
  }

  function moveSection(index: number, dir: -1 | 1) {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= state.sections.length) return;
    const copy = [...state.sections];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item!);
    setState({ ...state, sections: copy });
  }

  async function handleGalleryUpload(file: File | undefined) {
    if (!file) return;
    try {
      const { url } = await uploadMediaFile(file, "invitations");
      setState({
        ...state,
        galleryImages: [...state.galleryImages, url],
      });
    } catch {
      // ignore failed upload
    }
  }

  async function syncGuestsToR2(nextGuests: typeof state.guests) {
    if (!state.publishedSlug) return;
    try {
      await fetch("/api/orders/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "sync_invitation_guests",
          slug: state.publishedSlug,
          guests: nextGuests,
        }),
      });
    } catch {
      // ignore transient errors
    }
  }

  function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!newGuestName.trim()) return;
    const token = newGuestName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 14);
    const newId = `g-${Date.now()}`;
    const nextGuests = [
      {
        id: newId,
        name: newGuestName.trim(),
        phone: newGuestPhone.trim(),
        partySize: Math.max(1, Number(newGuestParty) || 1),
        inviteType: newGuestInviteType,
        table: newGuestTable.trim() || "Table 1",
        rsvp: "PENDING" as const,
        token: `${token}-${Date.now().toString().slice(-3)}`,
      },
      ...state.guests,
    ];
    setState({ ...state, guests: nextGuests });
    setPreviewGuestId(newId);
    void syncGuestsToR2(nextGuests);
    setNewGuestName("");
    setNewGuestPhone("");
  }

  function inferInviteType(rawType: string | undefined, partySize: number): GuestInviteType {
    const t = (rawType || "").toUpperCase();
    if (t.includes("FAMILY")) return "FAMILY";
    if (t.includes("COUPLE")) return "COUPLE";
    if (t.includes("SINGLE")) return "SINGLE";
    if (partySize <= 1) return "SINGLE";
    if (partySize === 2) return "COUPLE";
    return "FAMILY";
  }

  function handleBulkImportGuests() {
    const lines = bulkGuestText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const added = lines.map((line, idx) => {
      const parts = line.split(/[,\t|]/).map((p) => p.trim());
      const name = parts[0] || `Guest ${idx + 1}`;
      const phone = parts[1] || "";
      const maybeNum = Number(parts[2]);
      const hasTypeWord = Number.isNaN(maybeNum) && Boolean(parts[2]);
      const partySize = hasTypeWord
        ? Math.max(1, Number(parts[3]) || (parts[2]?.toUpperCase().includes("SINGLE") ? 1 : parts[2]?.toUpperCase().includes("COUPLE") ? 2 : 4))
        : Math.max(1, maybeNum || 1);
      const inviteType = inferInviteType(hasTypeWord ? parts[2] : undefined, partySize);
      const slugTok = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 12) || "guest";
      return {
        id: `g-${Date.now()}-${idx}`,
        name,
        phone,
        partySize,
        inviteType,
        table: "Table 1",
        rsvp: "PENDING" as const,
        token: `${slugTok}-${Date.now().toString().slice(-3)}${idx}`,
      };
    });

    const nextGuests = [...added, ...state.guests];
    setState({ ...state, guests: nextGuests });
    if (added[0]) setPreviewGuestId(added[0].id);
    void syncGuestsToR2(nextGuests);
    setBulkGuestText("");
  }

  async function handleInvitationCheckout(cardSandboxOutcome?: "SUCCESS" | "FAILED") {
    setInvPayError("");
    if (!invBuyerName.trim() || !invBuyerEmail.trim() || !invBuyerPhone.trim()) {
      setInvPayError("Please enter your Full Name, Email, and WhatsApp Number.");
      return;
    }
    if (invPayMethod === "BANK_TRANSFER" && !invReceiptUrl) {
      setInvPayError("Please upload your bank transfer receipt first.");
      return;
    }

    const tplLabel =
      PLATFORM_TEMPLATES.find((t) => t.id === state.templateId)?.label ?? state.templateId;

    setInvPayBusy(true);
    try {
      const res = await fetch("/api/orders/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "invitation_checkout",
          checkout: {
            templateId: state.templateId,
            templateLabel: tplLabel,
            coupleTitle: `${state.data.brideName} & ${state.data.groomName}`,
            eventDate: state.data.dateLabel,
            venue: `${state.data.hotelTitle} (${state.data.hotelLocation})`,
            buyerName: invBuyerName.trim(),
            buyerEmail: invBuyerEmail.trim(),
            buyerPhone: invBuyerPhone.trim(),
            feeMinor: templateFeeMinor,
            paymentMethod: invPayMethod,
            cardSandboxOutcome,
            receiptUrl: invPayMethod === "BANK_TRANSFER" ? invReceiptUrl : undefined,
            snapshot: state,
          },
        }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        invitation?: {
          id: string;
          slug?: string;
          paymentStatus?: "WAITING_CONFIRMATION" | "CONFIRMED";
          paymentMethod?: "CARD_SANDBOX" | "BANK_TRANSFER";
          receiptUrl?: string;
        };
      };
      if (!res.ok || !payload.ok || !payload.invitation) {
        setInvPayError(payload.error || "Could not process template fee payment.");
        return;
      }

      setState({
        ...state,
        bookingRef: payload.invitation.id,
        publishedSlug: payload.invitation.slug,
        paymentStatus: payload.invitation.paymentStatus ?? "CONFIRMED",
        paymentMethod: payload.invitation.paymentMethod,
        receiptUrl: payload.invitation.receiptUrl,
      });
    } catch (err) {
      setInvPayError(err instanceof Error ? err.message : "Network error during checkout.");
    } finally {
      setInvPayBusy(false);
    }
  }

  async function refreshInvitationPaymentStatus() {
    if (!state.bookingRef) return;
    setInvPayBusy(true);
    try {
      const res = await fetch(
        `/api/orders/store?ref=${encodeURIComponent(state.bookingRef)}`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          invitation?: { paymentStatus?: "WAITING_CONFIRMATION" | "CONFIRMED" | "REJECTED"; slug?: string };
        };
        if (data.invitation?.paymentStatus) {
          setState({
            ...state,
            paymentStatus: data.invitation.paymentStatus,
            publishedSlug: data.invitation.slug || state.publishedSlug,
          });
        }
      }
    } finally {
      setInvPayBusy(false);
    }
  }

  function buildPublishWhatsAppUrl() {
    const activeNames = state.sections.filter((s) => s.enabled).map((s) => s.label).join(", ");
    const lines = [
      `Hello ${shop.brandName}! Please publish my E-Invitation:`,
      `*Template:* ${PLATFORM_TEMPLATES.find((t) => t.id === state.templateId)?.label ?? state.templateId}`,
      `*Couple / Hosts:* ${state.data.brideName} & ${state.data.groomName}`,
      `*Date:* ${state.data.dateLabel}`,
      `*Venue:* ${state.data.hotelTitle} (${state.data.hotelLocation})`,
      `*Enabled Sections:* ${activeNames}`,
      `*Guest Count Listed:* ${state.guests.length} guests`,
    ];
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  const totalGuests = state.guests.reduce((sum, g) => sum + g.partySize, 0);
  const acceptedGuests = state.guests.filter((g) => g.rsvp === "ACCEPTED").reduce((sum, g) => sum + g.partySize, 0);
  const totalEstimated = state.budget.reduce((sum, b) => sum + b.estimatedLkr, 0);
  const totalPaid = state.budget.reduce((sum, b) => sum + b.paidLkr, 0);

  if (hydrated && !user) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-[#f8f7fa] px-4 py-16 text-[#1f2937]">
        <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-xl">
          <span className="inline-block rounded-full bg-rose-100 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ce2b59]">
            Account Required
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-zinc-900">
            Create an Account to Edit Your Invitation
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600">
            Guests can browse templates and use the print cart without an account. Sign in or create a free account to customize, manage guests, and save your invitation.
          </p>
          <div className="mt-5 rounded-2xl border border-rose-100 bg-rose-50/70 p-4 text-left text-xs text-zinc-700">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#ce2b59]">
              Cached Draft Ready to Sync
            </p>
            <p className="mt-1 font-semibold text-zinc-900">
              {state.data.brideName} &amp; {state.data.groomName}
            </p>
            <p className="text-zinc-600">
              {state.data.dateLabel} · {state.data.hotelTitle}
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/account?next=/invitations/studio"
              className="w-full rounded-full bg-[#ce2b59] py-3 text-xs font-bold uppercase tracking-widest text-white shadow-md transition hover:bg-[#b02047]"
            >
              Create Account / Sign In to Edit →
            </Link>
            <Link
              href="/invitations"
              className="w-full rounded-full border border-zinc-300 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              ← Back to Invitation Templates
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f7fa] text-[#1f2937]">
      {/* Top Studio Header Bar */}
      <div className="border-b border-zinc-200 bg-white px-4 py-3 md:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-rose-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ce2b59]">
              Invitation Edit Platform
            </span>
            <span className="text-sm font-semibold text-zinc-800">
              {state.data.brideName} &amp; {state.data.groomName}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/invitations"
              className="rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              ← Back to Templates
            </Link>
            <Link
              href="/i/demo"
              target="_blank"
              className="rounded-full bg-[#161618] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#5b46f6]"
            >
              Open Live Demo ↗
            </Link>
          </div>
        </div>
      </div>

      {/* Main 3-Column Platform Layout */}
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[240px_1fr_370px]">
        {/* LEFT SIDEBAR */}
        <aside className="border-b border-zinc-200 bg-white p-4 lg:min-h-[calc(100vh-7.5rem)] lg:border-b-0 lg:border-r">
          {/* Countdown Pill */}
          <div className="mb-6 rounded-xl border border-rose-100 bg-rose-50/70 p-3.5">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-[#ce2b59]">{daysUntil}</span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#ce2b59]">Days Until</p>
                <p className="text-[11px] text-zinc-600">{state.data.dateLabel}</p>
              </div>
            </div>
          </div>

          <nav className="space-y-5 text-xs">
            <div>
              <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Invitation
              </p>
              <ul className="space-y-1">
                {(
                  [
                    ["overview", "Overview"],
                    ["edit", "Edit invitation"],
                  ] as [NavView, string][]
                ).map(([id, label]) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setView(id)}
                      className={`w-full rounded-lg px-3 py-2 text-left font-medium transition ${
                        view === id
                          ? "bg-rose-50 text-[#ce2b59] font-semibold"
                          : "text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Guest Management
              </p>
              <ul className="space-y-1">
                {(
                  [
                    ["guests", `Guest List & Links (${state.guests.length})`],
                    ["rsvp", "RSVP & Tables"],
                  ] as [NavView, string][]
                ).map(([id, label]) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setView(id)}
                      className={`w-full rounded-lg px-3 py-2 text-left font-medium transition ${
                        view === id
                          ? "bg-rose-50 text-[#ce2b59] font-semibold"
                          : "text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Planning Tools
              </p>
              <ul className="space-y-1">
                {(
                  [
                    ["tasks", "Task Checklist"],
                    ["budget", "Budget Management"],
                  ] as [NavView, string][]
                ).map(([id, label]) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setView(id)}
                      className={`w-full rounded-lg px-3 py-2 text-left font-medium transition ${
                        view === id
                          ? "bg-rose-50 text-[#ce2b59] font-semibold"
                          : "text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </aside>

        {/* CENTER WORKSPACE */}
        <main className="p-5 md:p-8">
          {/* VIEW: OVERVIEW */}
          {view === "overview" && (
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#ce2b59]">Invitation</p>
                <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900">Overview</h1>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                  <p className="text-xs text-zinc-500">Invited Guests</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">{totalGuests}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                  <p className="text-xs text-zinc-500">Confirmed Attending</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600">{acceptedGuests}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                  <p className="text-xs text-zinc-500">Active Sections</p>
                  <p className="mt-1 text-2xl font-bold text-[#ce2b59]">
                    {state.sections.filter((s) => s.enabled).length} / {state.sections.length}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h2 className="font-semibold text-zinc-900">Quick Actions</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setView("edit")}
                    className="rounded-lg bg-[#ce2b59] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Edit Invitation Sections
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("guests")}
                    className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
                  >
                    Add Guests &amp; Send WhatsApp Links
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: EDIT INVITATION (Matching screenshot accordion + toggles) */}
          {view === "edit" && (
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#ce2b59]">Invitation</p>
                <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900">Edit invitation</h1>
              </div>

              {/* Template Selector */}
              <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
                <label htmlFor="tpl-select" className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Template
                </label>
                <select
                  id="tpl-select"
                  value={state.templateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-medium text-zinc-900 focus:border-[#ce2b59] focus:outline-none"
                >
                  {customVideos.map((v) => (
                    <option key={v.id} value={v.id}>
                      ★ {v.name} (Uploaded Video)
                    </option>
                  ))}
                  {PLATFORM_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      ● {t.label}
                    </option>
                  ))}
                </select>

                {/* Layout Style Selector */}
                <label htmlFor="layout-style-select" className="mt-4 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Design Layout
                </label>
                <select
                  id="layout-style-select"
                  value={state.layoutStyle}
                  onChange={(e) =>
                    setState({ ...state, layoutStyle: e.target.value as InvitationLayoutStyle })
                  }
                  className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-medium text-zinc-900 focus:border-[#ce2b59] focus:outline-none"
                >
                  <option value="classic">✨ Classic Interactive Entry</option>
                  <option value="luxury-mobile">👑 Luxury Mobile (Sticky Nav, Arch RSVP &amp; Petals)</option>
                  <option value="video-cinema">🎬 Video Cinema (Built-in Animated Film &amp; Wax Seal)</option>
                </select>

                {/* Video Cinema Studio Controls — built-in animation/video, customer only edits details */}
                {state.layoutStyle === "video-cinema" && (
                  <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                        🎬 Built-in Video Template Settings
                      </p>
                      <span className="text-[10px] text-amber-800/75">Animation &amp; music included</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-zinc-700">Cinema Theme Scene</label>
                        <select
                          value={state.videoCinema.themeId}
                          onChange={(e) => {
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, themeId: e.target.value as VideoCinemaThemeId },
                            });
                            setPreviewKey((k) => k + 1);
                          }}
                          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs font-medium"
                        >
                          {Object.values(VIDEO_CINEMA_THEMES).map((th) => (
                            <option key={th.id} value={th.id}>
                              {th.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-zinc-700">Personalized Guest Greeting</label>
                        <input
                          value={state.videoCinema.guestGreeting}
                          onChange={(e) =>
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, guestGreeting: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-zinc-700">Wax Seal Prompt</label>
                        <input
                          value={state.videoCinema.sealPrompt}
                          onChange={(e) =>
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, sealPrompt: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="flex flex-col justify-end gap-1.5 pb-1 text-xs text-zinc-700">
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={state.videoCinema.enableScratchDate}
                            onChange={(e) =>
                              setState({
                                ...state,
                                videoCinema: { ...state.videoCinema, enableScratchDate: e.target.checked },
                              })
                            }
                          />
                          Scratch-to-Reveal Wedding Date
                        </label>
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={state.videoCinema.enablePetals}
                            onChange={(e) =>
                              setState({
                                ...state,
                                videoCinema: { ...state.videoCinema, enablePetals: e.target.checked },
                              })
                            }
                          />
                          Floating Ambient Petals
                        </label>
                        {(VIDEO_CINEMA_THEMES[state.videoCinema.themeId]?.hasKissScene ||
                          Boolean(state.videoCinema.customHasKissScene)) && (
                          <label className="inline-flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 font-medium text-rose-900">
                            <input
                              type="checkbox"
                              checked={Boolean(state.videoCinema.includeKissScene)}
                              onChange={(e) => {
                                setState({
                                  ...state,
                                  videoCinema: {
                                    ...state.videoCinema,
                                    includeKissScene: e.target.checked,
                                  },
                                });
                                setPreviewKey((k) => k + 1);
                              }}
                            />
                            Include romantic kiss scene (off by default)
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Customer Custom Video & Audio Upload (Tick-to-Expand) */}
                    <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-zinc-900">
                          <input
                            type="checkbox"
                            checked={showOwnMediaUpload}
                            onChange={(e) => setShowOwnMediaUpload(e.target.checked)}
                          />
                          Do you want to upload your own video &amp; song?
                        </label>
                        {(state.videoCinema.customVideoUrl || state.videoCinema.customAudioUrl) && (
                          <button
                            type="button"
                            onClick={() => {
                              setState({
                                ...state,
                                videoCinema: {
                                  ...state.videoCinema,
                                  customVideoUrl: undefined,
                                  customAudioUrl: undefined,
                                },
                              });
                              setPreviewKey((k) => k + 1);
                            }}
                            className="text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            Reset to Template Default
                          </button>
                        )}
                      </div>

                      {showOwnMediaUpload && (
                        <>
                          <p className="text-[11px] text-zinc-500">
                            Audio is automatically extracted &amp; played from your uploaded video unless you upload a separate MP3 song.
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block font-medium text-zinc-700">
                                Custom 9:16 Video (.mp4 / .webm)
                              </label>
                              <input
                                type="file"
                                accept="video/mp4,video/webm"
                                disabled={Boolean(uploadingCustomMedia)}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setUploadingCustomMedia("video");
                                  try {
                                    const res = await uploadMediaFile(file, "invitations");
                                    setState({
                                      ...state,
                                      layoutStyle: "video-cinema",
                                      videoCinema: {
                                        ...state.videoCinema,
                                        themeId: "luxury-envelope-video",
                                        customVideoUrl: res.url,
                                      },
                                    });
                                    setPreviewKey((k) => k + 1);
                                  } finally {
                                    setUploadingCustomMedia("");
                                  }
                                }}
                                className="block w-full text-[11px] file:mr-2 file:rounded-md file:border-0 file:bg-zinc-900 file:px-2.5 py-1 file:text-[11px] file:font-semibold file:text-white"
                              />
                              {uploadingCustomMedia === "video" && (
                                <p className="mt-1 text-sky-700">Uploading your video...</p>
                              )}
                              {state.videoCinema.customVideoUrl && (
                                <p className="mt-1 text-emerald-700 font-medium">✓ Custom video active</p>
                              )}
                            </div>
                            <div>
                              <label className="mb-1 block font-medium text-zinc-700">
                                Custom Background Song (.mp3)
                              </label>
                              <input
                                type="file"
                                accept="audio/mpeg"
                                disabled={Boolean(uploadingCustomMedia)}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setUploadingCustomMedia("audio");
                                  try {
                                    const res = await uploadMediaFile(file, "invitations");
                                    setState({
                                      ...state,
                                      videoCinema: {
                                        ...state.videoCinema,
                                        customAudioUrl: res.url,
                                        musicUrl: res.url,
                                      },
                                    });
                                    setPreviewKey((k) => k + 1);
                                  } finally {
                                    setUploadingCustomMedia("");
                                  }
                                }}
                                className="block w-full text-[11px] file:mr-2 file:rounded-md file:border-0 file:bg-zinc-700 file:px-2.5 py-1 file:text-[11px] file:font-semibold file:text-white"
                              />
                              {uploadingCustomMedia === "audio" && (
                                <p className="mt-1 text-sky-700">Uploading your song...</p>
                              )}
                              {state.videoCinema.customAudioUrl && (
                                <p className="mt-1 text-emerald-700 font-medium">✓ Custom song active</p>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-zinc-700">Ceremony Title &amp; Time</label>
                        <input
                          value={state.videoCinema.ceremonyTitle}
                          onChange={(e) =>
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, ceremonyTitle: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={state.videoCinema.ceremonyTime}
                          onChange={(e) =>
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, ceremonyTime: e.target.value },
                            })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-zinc-700">Reception Title &amp; Time</label>
                        <input
                          value={state.videoCinema.receptionTitle}
                          onChange={(e) =>
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, receptionTitle: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={state.videoCinema.receptionTime}
                          onChange={(e) =>
                            setState({
                              ...state,
                              videoCinema: { ...state.videoCinema, receptionTime: e.target.value },
                            })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-zinc-700">Dress Code Color Palette Swatches</label>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {state.videoCinema.paletteSwatches.map((hex, i) => (
                          <input
                            key={i}
                            type="color"
                            value={hex}
                            aria-label={`Palette color ${i + 1}`}
                            onChange={(e) => {
                              const next = [...state.videoCinema.paletteSwatches];
                              next[i] = e.target.value;
                              setState({
                                ...state,
                                videoCinema: { ...state.videoCinema, paletteSwatches: next },
                              });
                            }}
                            className="h-7 w-9 cursor-pointer rounded border border-zinc-300 bg-white p-0.5"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Entry Interaction Selector */}
                {state.layoutStyle === "classic" && (
                  <>
                    <label htmlFor="entry-type-select" className="mt-4 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Entry Interaction
                    </label>
                    <select
                      id="entry-type-select"
                      value={state.entryType}
                      onChange={(e) =>
                        setState({ ...state, entryType: e.target.value as InvitationEntryType })
                      }
                      className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-medium text-zinc-900 focus:border-[#ce2b59] focus:outline-none"
                    >
                      <option value="slider">🤝 Slide Bride &amp; Groom Together</option>
                      <option value="envelope">✉ Tap to Open Envelope</option>
                      <option value="petal-bloom">🌸 Petal Bloom</option>
                      <option value="typewriter">⌨ Typewriter Reveal</option>
                      <option value="wax-seal">🕯 Tap Wax Seal</option>
                      <option value="scroll-cinematic">🎬 Scroll Cinematic</option>
                    </select>
                  </>
                )}
                <p className="mt-2 text-[10px] text-zinc-400">
                  Switch between Classic animated openers and Luxury Mobile (with sticky header, arch gallery &amp; bottom nav).
                </p>
              </div>

              <p className="text-center text-xs text-zinc-400">
                Reorder sections, toggle to show/hide, and click any row to edit details
              </p>

              {/* Accordion Section Rows */}
              <div className="space-y-2.5">
                {state.sections.map((sec, idx) => {
                  const isOpen = expanded === sec.id;
                  return (
                    <div key={sec.id} className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
                      <div className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex flex-col text-[10px] leading-none text-zinc-400">
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              disabled={idx === 0}
                              title="Move up"
                              className="hover:text-zinc-800 disabled:opacity-30"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              disabled={idx === state.sections.length - 1}
                              title="Move down"
                              className="hover:text-zinc-800 disabled:opacity-30"
                            >
                              ▼
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : sec.id)}
                            className="text-left text-sm font-semibold text-zinc-800 hover:text-[#ce2b59]"
                          >
                            {sec.label}
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : sec.id)}
                            className="text-xs text-zinc-400 hover:text-zinc-700"
                            aria-label={`Expand ${sec.label}`}
                          >
                            {isOpen ? "▴" : "▾"}
                          </button>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={sec.enabled}
                            onClick={() => toggleSection(sec.id)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                              sec.enabled ? "bg-[#ce2b59]" : "bg-zinc-300"
                            }`}
                          >
                            <span
                              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                                sec.enabled ? "translate-x-5" : "translate-x-0.5"
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Expanded Fields */}
                      {isOpen && (
                        <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/70 p-4 text-sm">
                          {sec.id === "hero" && (
                            <>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                  <label className="text-xs font-medium text-zinc-600">Greeting</label>
                                  <input
                                    value={state.data.greeting}
                                    onChange={(e) => setState({ ...state, data: { ...state.data, greeting: e.target.value } })}
                                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-600">Slider Prompt</label>
                                  <input
                                    value={state.data.sliderLabel}
                                    onChange={(e) => setState({ ...state, data: { ...state.data, sliderLabel: e.target.value } })}
                                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                  />
                                </div>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                  <label className="text-xs font-medium text-zinc-600">Bride / Host 1 Name</label>
                                  <input
                                    value={state.data.brideName}
                                    onChange={(e) => setState({ ...state, data: { ...state.data, brideName: e.target.value } })}
                                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-600">Groom / Host 2 Name</label>
                                  <input
                                    value={state.data.groomName}
                                    onChange={(e) => setState({ ...state, data: { ...state.data, groomName: e.target.value } })}
                                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                  />
                                </div>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                  <label className="text-xs font-medium text-zinc-600">Bride&apos;s Parents</label>
                                  <input
                                    value={state.data.brideParents}
                                    onChange={(e) => setState({ ...state, data: { ...state.data, brideParents: e.target.value } })}
                                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs font-medium text-zinc-600">Groom&apos;s Parents</label>
                                  <input
                                    value={state.data.groomParents}
                                    onChange={(e) => setState({ ...state, data: { ...state.data, groomParents: e.target.value } })}
                                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                  />
                                </div>
                              </div>
                            </>
                          )}

                          {sec.id === "countdown" && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="text-xs font-medium text-zinc-600">Display Date Label</label>
                                <input
                                  value={state.data.dateLabel}
                                  onChange={(e) => setState({ ...state, data: { ...state.data, dateLabel: e.target.value } })}
                                  placeholder="20 · DECEMBER · 2027"
                                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-zinc-600">Countdown Target Date &amp; Time</label>
                                <input
                                  type="datetime-local"
                                  value={(() => {
                                    const d = new Date(state.data.targetDateIso);
                                    if (Number.isNaN(d.getTime())) return "2027-12-20T09:18";
                                    const pad = (n: number) => String(n).padStart(2, "0");
                                    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
                                  })()}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (!val) return;
                                    const d = new Date(val);
                                    if (Number.isNaN(d.getTime())) return;
                                    const months = [
                                      "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
                                      "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
                                    ];
                                    const autoLabel = `${String(d.getDate()).padStart(2, "0")} · ${months[d.getMonth()]} · ${d.getFullYear()}`;
                                    setState({
                                      ...state,
                                      data: {
                                        ...state.data,
                                        targetDateIso: d.toISOString(),
                                        dateLabel: autoLabel,
                                      },
                                    });
                                  }}
                                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                                <p className="mt-1 text-[10px] text-zinc-500">
                                  Picking a date updates both the live countdown timer and display date label automatically.
                                </p>
                              </div>
                            </div>
                          )}

                          {sec.id === "story" && (
                            <div>
                              <label className="text-xs font-medium text-zinc-600">Story / Purpose Message</label>
                              <textarea
                                rows={2}
                                value={state.data.purposeText}
                                onChange={(e) => setState({ ...state, data: { ...state.data, purposeText: e.target.value } })}
                                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}

                          {sec.id === "events" && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="text-xs font-medium text-zinc-600">Ceremony / Nakath Time</label>
                                <input
                                  value={state.data.timeText}
                                  onChange={(e) => setState({ ...state, data: { ...state.data, timeText: e.target.value } })}
                                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-zinc-600">Invitation Closing</label>
                                <input
                                  value={state.data.endingText}
                                  onChange={(e) => setState({ ...state, data: { ...state.data, endingText: e.target.value } })}
                                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                              </div>
                            </div>
                          )}

                          {sec.id === "dresscode" && (
                            <div>
                              <label className="text-xs font-medium text-zinc-600">Dress Code Note</label>
                              <input
                                value={state.dressCode}
                                onChange={(e) => setState({ ...state, dressCode: e.target.value })}
                                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}

                          {sec.id === "gallery" && (
                            <div className="space-y-3">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleGalleryUpload(e.target.files?.[0])}
                                className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#ce2b59] file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white"
                              />
                              <div className="grid grid-cols-3 gap-2">
                                {state.galleryImages.map((src, i) => (
                                  <div key={src + i} className="relative">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={src} alt={`Gallery ${i + 1}`} className="h-20 w-full rounded-md object-cover" />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setState({
                                          ...state,
                                          galleryImages: state.galleryImages.filter((_, idx) => idx !== i),
                                        })
                                      }
                                      className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 text-[10px] text-white"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {sec.id === "venue" && (
                            <div className="space-y-3">
                              <div className="grid gap-3 sm:grid-cols-3">
                                <input
                                  value={state.data.hotelTitle}
                                  placeholder="Hotel"
                                  onChange={(e) => setState({ ...state, data: { ...state.data, hotelTitle: e.target.value } })}
                                  className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                                <input
                                  value={state.data.hotelSubtitle}
                                  placeholder="Hall"
                                  onChange={(e) => setState({ ...state, data: { ...state.data, hotelSubtitle: e.target.value } })}
                                  className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                                <input
                                  value={state.data.hotelLocation}
                                  placeholder="City"
                                  onChange={(e) => setState({ ...state, data: { ...state.data, hotelLocation: e.target.value } })}
                                  className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                                />
                              </div>
                              <input
                                value={state.data.mapUrl}
                                placeholder="Google Maps URL"
                                onChange={(e) => setState({ ...state, data: { ...state.data, mapUrl: e.target.value } })}
                                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}

                          {sec.id === "rsvp" && (
                            <p className="text-xs text-zinc-600">
                              Guests can submit their name and phone number directly on the invitation page. Responses appear in RSVP &amp; Tables.
                            </p>
                          )}

                          {sec.id === "contacts" && (
                            <div className="space-y-2">
                              {state.contacts.map((c, i) => (
                                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                                  <input
                                    value={c.label}
                                    onChange={(e) => {
                                      const next = [...state.contacts];
                                      next[i] = { ...c, label: e.target.value };
                                      setState({ ...state, contacts: next });
                                    }}
                                    className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                                  />
                                  <input
                                    value={c.phone}
                                    onChange={(e) => {
                                      const next = [...state.contacts];
                                      next[i] = { ...c, phone: e.target.value };
                                      setState({ ...state, contacts: next });
                                    }}
                                    className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setState({ ...state, contacts: state.contacts.filter((_, idx) => idx !== i) })
                                    }
                                    className="text-xs text-rose-600"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setState({
                                    ...state,
                                    contacts: [...state.contacts, { label: "Family Contact", phone: "+94 77 000 0000" }],
                                  })
                                }
                                className="text-xs font-semibold text-[#ce2b59] underline"
                              >
                                + Add Contact Number
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW: GUEST LIST & WHATSAPP LINKS */}
          {view === "guests" && (
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#ce2b59]">Guest Management</p>
                <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900">Guest List &amp; Links</h1>
              </div>

              <form onSubmit={handleAddGuest} className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-5">
                <input
                  required
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Guest / Family name"
                  className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
                <input
                  value={newGuestPhone}
                  onChange={(e) => setNewGuestPhone(e.target.value)}
                  placeholder="WhatsApp (077...)"
                  className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
                <select
                  value={newGuestInviteType}
                  onChange={(e) => {
                    const nextType = e.target.value as GuestInviteType;
                    setNewGuestInviteType(nextType);
                    if (nextType === "SINGLE") setNewGuestParty("1");
                    else if (nextType === "COUPLE") setNewGuestParty("2");
                    else if (Number(newGuestParty) < 3) setNewGuestParty("4");
                  }}
                  className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
                >
                  <option value="SINGLE">Single Person</option>
                  <option value="COUPLE">Couple</option>
                  <option value="FAMILY">Family</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={newGuestParty}
                  onChange={(e) => setNewGuestParty(e.target.value)}
                  placeholder="Seats"
                  className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
                <button type="submit" className="rounded-md bg-[#ce2b59] px-4 py-2 text-xs font-bold uppercase text-white">
                  + Add Guest
                </button>
              </form>

              {/* PAYMENT GATE OR UNLOCKED SHARE BANNER */}
              {!isPaid ? (
                <div className="rounded-2xl border-2 border-[#ce2b59]/30 bg-white p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                    <div>
                      <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ce2b59]">
                        Template Fee Required to Share
                      </span>
                      <h2 className="mt-1 font-display text-xl font-bold text-zinc-900">
                        Unlock Unlimited Guest Invites &amp; Your Unique Link
                      </h2>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-zinc-500">One-time Template Fee</p>
                      <p className="font-display text-2xl font-bold text-[#ce2b59]">
                        {formatLkr(templateFeeMinor)}
                      </p>
                    </div>
                  </div>

                  {isWaitingBank ? (
                    <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                      <p className="font-bold">
                        Bank Transfer Receipt Received (Ref: {state.bookingRef}) — Waiting Admin Verification
                      </p>
                      <p>
                        Your customized invitation and receipt have been submitted. Once our admin confirms your
                        bank transfer, your unique link (<code>/i/{state.publishedSlug}</code>) and unlimited
                        WhatsApp sharing will unlock automatically.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={invPayBusy}
                          onClick={() => void refreshInvitationPaymentStatus()}
                          className="rounded-lg bg-amber-800 px-3.5 py-2 font-semibold text-white hover:bg-amber-900 disabled:opacity-50"
                        >
                          {invPayBusy ? "Checking..." : "Check Confirmation Status"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          value={invBuyerName}
                          onChange={(e) => setInvBuyerName(e.target.value)}
                          placeholder="Your Full Name *"
                          className="rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                        <input
                          type="email"
                          value={invBuyerEmail}
                          onChange={(e) => setInvBuyerEmail(e.target.value)}
                          placeholder="Your Email *"
                          className="rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                        <input
                          type="tel"
                          value={invBuyerPhone}
                          onChange={(e) => setInvBuyerPhone(e.target.value)}
                          placeholder="Your WhatsApp (077...) *"
                          className="rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-200 p-3 text-xs hover:border-[#ce2b59]">
                          <input
                            type="radio"
                            name="invPayMethod"
                            checked={invPayMethod === "CARD_SANDBOX"}
                            onChange={() => {
                              setInvPayMethod("CARD_SANDBOX");
                              setInvPayError("");
                            }}
                            className="mt-0.5"
                          />
                          <div>
                            <p className="font-semibold text-zinc-900">Card Payment (Sandbox Test)</p>
                            <p className="text-zinc-500">Instant unlock on Payment Complete</p>
                          </div>
                        </label>
                        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-200 p-3 text-xs hover:border-[#ce2b59]">
                          <input
                            type="radio"
                            name="invPayMethod"
                            checked={invPayMethod === "BANK_TRANSFER"}
                            onChange={() => {
                              setInvPayMethod("BANK_TRANSFER");
                              setInvPayError("");
                            }}
                            className="mt-0.5"
                          />
                          <div>
                            <p className="font-semibold text-zinc-900">Bank Transfer (Upload Receipt)</p>
                            <p className="text-zinc-500">Unlocks after Admin confirms slip</p>
                          </div>
                        </label>
                      </div>

                      {invPayMethod === "BANK_TRANSFER" && (
                        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                          <p className="font-semibold text-zinc-900">
                            Transfer {formatLkr(templateFeeMinor)} and upload your bank receipt:
                          </p>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setInvUploadingReceipt(true);
                              setInvPayError("");
                              try {
                                const uploaded = await uploadMediaFile(file, "receipts");
                                setInvReceiptUrl(uploaded.url);
                              } catch (err) {
                                setInvPayError(
                                  err instanceof Error ? err.message : "Failed to upload receipt.",
                                );
                              } finally {
                                setInvUploadingReceipt(false);
                              }
                            }}
                            className="block w-full text-xs"
                          />
                          {invUploadingReceipt && (
                            <p className="text-sky-700">Uploading receipt...</p>
                          )}
                          {invReceiptUrl && (
                            <p className="font-medium text-emerald-700">
                              Receipt uploaded:{" "}
                              <a href={invReceiptUrl} target="_blank" rel="noreferrer" className="underline">
                                View receipt
                              </a>
                            </p>
                          )}
                        </div>
                      )}

                      {invPayError && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                          {invPayError}
                        </p>
                      )}

                      {invPayMethod === "CARD_SANDBOX" ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            disabled={invPayBusy}
                            onClick={() => void handleInvitationCheckout("SUCCESS")}
                            className="rounded-xl bg-[#ce2b59] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#b02047] disabled:opacity-50"
                          >
                            {invPayBusy ? "Processing..." : "Payment Complete (Sandbox)"}
                          </button>
                          <button
                            type="button"
                            disabled={invPayBusy}
                            onClick={() => void handleInvitationCheckout("FAILED")}
                            className="rounded-xl border border-red-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            Payment Not Complete
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={invPayBusy || invUploadingReceipt}
                          onClick={() => void handleInvitationCheckout()}
                          className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 disabled:opacity-50"
                        >
                          {invPayBusy ? "Submitting..." : "Submit Bank Transfer Receipt"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs">
                  <div>
                    <span className="inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Unlocked · Unlimited Invites Active
                    </span>
                    <p className="mt-1 font-semibold text-emerald-950">
                      Your Unique Invitation Link:{" "}
                      <Link
                        href={`/i/${state.publishedSlug}`}
                        target="_blank"
                        className="font-mono underline"
                      >
                        /i/{state.publishedSlug}
                      </Link>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== "undefined") {
                        void navigator.clipboard.writeText(
                          `${window.location.origin}/i/${state.publishedSlug}`,
                        );
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }
                    }}
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 font-semibold text-white hover:bg-emerald-800"
                  >
                    {copiedLink ? "✓ Link Copied!" : "Copy Master Link"}
                  </button>
                </div>
              )}

              {/* Bulk Paste Unlimited Guests */}
              <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Bulk Add WhatsApp &amp; Name List (Unlimited Guests)
                  </p>
                  <span className="text-[11px] text-zinc-500">
                    Format: Name, WhatsApp Number, Invitee Count
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={bulkGuestText}
                  onChange={(e) => setBulkGuestText(e.target.value)}
                  placeholder={"Kasun Perera, 0771234567, 2\nAmaya Silva, 0719876543, 4"}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleBulkImportGuests}
                  className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  + Import Guest List
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500">
                    <tr>
                      <th className="p-3.5">Guest</th>
                      <th className="p-3.5">Invitees</th>
                      <th className="p-3.5">Unique Invite Link</th>
                      <th className="p-3.5">WhatsApp Share</th>
                      <th className="p-3.5"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {state.guests.map((g) => {
                      const origin = typeof window !== "undefined" ? window.location.origin : "";
                      const personalUrl = isPaid
                        ? `${origin}/i/${state.publishedSlug}?g=${encodeURIComponent(g.token)}`
                        : `${origin}/i/demo`;
                      const waPhone = normalizeWhatsAppPhone(g.phone);
                      const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
                        `Dear ${g.name},\n\nYou and your family/party (${g.partySize} ${g.partySize === 1 ? "guest" : "guests"}) are warmly invited to ${state.data.brideName} & ${state.data.groomName}'s celebration on ${state.data.dateLabel} at ${state.data.hotelTitle}!\n\nOpen your personal invitation & RSVP here:\n${personalUrl}`,
                      )}`;
                      return (
                        <tr key={g.id}>
                          <td className="p-3.5">
                            <p className="font-medium text-zinc-900">{g.name}</p>
                            <p className="text-xs text-zinc-500">{g.phone || "No phone"}</p>
                          </td>
                          <td className="p-3.5">
                            <span className="font-semibold">{g.partySize}</span>{" "}
                            <span className="ml-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                              {g.inviteType === "FAMILY"
                                ? "Family"
                                : g.inviteType === "COUPLE"
                                  ? "Couple"
                                  : g.inviteType === "SINGLE"
                                    ? "Single"
                                    : g.partySize === 1
                                      ? "Single"
                                      : g.partySize === 2
                                        ? "Couple"
                                        : "Family"}
                            </span>
                          </td>
                          <td className="p-3.5 text-xs font-mono text-zinc-600">
                            {isPaid ? (
                              <Link href={`/i/${state.publishedSlug}?g=${g.token}`} target="_blank" className="text-sky-700 underline">
                                /i/{state.publishedSlug}?g={g.token}
                              </Link>
                            ) : (
                              <span className="text-zinc-400">Locked until paid</span>
                            )}
                          </td>
                          <td className="p-3.5">
                            {isPaid ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/25"
                              >
                                Send via WhatsApp →
                              </a>
                            ) : (
                              <span className="inline-block rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-400">
                                Pay fee to unlock
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                const nextGuests = state.guests.filter((item) => item.id !== g.id);
                                setState({ ...state, guests: nextGuests });
                                void syncGuestsToR2(nextGuests);
                              }}
                              className="text-xs text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW: RSVP & TABLES */}
          {view === "rsvp" && (
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#ce2b59]">Guest Management</p>
                <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900">RSVP &amp; Table Arrangement</h1>
              </div>
              <div className="space-y-3">
                {state.guests.map((g) => (
                  <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
                    <div>
                      <p className="font-semibold text-zinc-900">{g.name}</p>
                      <p className="text-xs text-zinc-500">{g.partySize} seats · {g.table}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={g.table}
                        onChange={(e) =>
                          setState({
                            ...state,
                            guests: state.guests.map((x) => (x.id === g.id ? { ...x, table: e.target.value } : x)),
                          })
                        }
                        className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs"
                      >
                        <option value="Table 1">Table 1</option>
                        <option value="Table 2">Table 2</option>
                        <option value="Table 3">Table 3</option>
                        <option value="VIP Table">VIP Table</option>
                      </select>
                      <select
                        value={g.rsvp}
                        onChange={(e) =>
                          setState({
                            ...state,
                            guests: state.guests.map((x) =>
                              x.id === g.id ? { ...x, rsvp: e.target.value as typeof g.rsvp } : x,
                            ),
                          })
                        }
                        className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="ACCEPTED">Accepted</option>
                        <option value="PENDING">Pending</option>
                        <option value="DECLINED">Declined</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: TASK CHECKLIST */}
          {view === "tasks" && (
            <div className="space-y-5">
              <h1 className="font-display text-3xl font-bold text-zinc-900">Task Checklist</h1>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTask.trim()) return;
                  setState({
                    ...state,
                    tasks: [...state.tasks, { id: `t-${Date.now()}`, title: newTask.trim(), done: false }],
                  });
                  setNewTask("");
                }}
                className="flex gap-2"
              >
                <input
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="Add new wedding/party task..."
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm"
                />
                <button type="submit" className="rounded-lg bg-[#ce2b59] px-4 py-2 text-xs font-bold text-white">
                  + Add
                </button>
              </form>
              <ul className="space-y-2">
                {state.tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3.5">
                    <label className="flex items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() =>
                          setState({
                            ...state,
                            tasks: state.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                          })
                        }
                        className="h-4 w-4 accent-[#ce2b59]"
                      />
                      <span className={t.done ? "line-through text-zinc-400" : "text-zinc-800"}>{t.title}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setState({ ...state, tasks: state.tasks.filter((x) => x.id !== t.id) })}
                      className="text-xs text-rose-600"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* VIEW: BUDGET MANAGEMENT */}
          {view === "budget" && (
            <div className="space-y-5">
              <h1 className="font-display text-3xl font-bold text-zinc-900">Budget Management</h1>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Total Estimated</p>
                  <p className="mt-1 text-xl font-bold text-zinc-900">{formatLkr(totalEstimated * 100)}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Total Paid</p>
                  <p className="mt-1 text-xl font-bold text-emerald-600">{formatLkr(totalPaid * 100)}</p>
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newBudgetItem.trim()) return;
                  setState({
                    ...state,
                    budget: [
                      ...state.budget,
                      { id: `b-${Date.now()}`, item: newBudgetItem.trim(), estimatedLkr: Number(newBudgetEst) || 0, paidLkr: 0 },
                    ],
                  });
                  setNewBudgetItem("");
                  setNewBudgetEst("");
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  value={newBudgetItem}
                  onChange={(e) => setNewBudgetItem(e.target.value)}
                  placeholder="Expense item (e.g. Decor)"
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm"
                />
                <input
                  type="number"
                  value={newBudgetEst}
                  onChange={(e) => setNewBudgetEst(e.target.value)}
                  placeholder="Estimated LKR"
                  className="w-40 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm"
                />
                <button type="submit" className="rounded-lg bg-[#ce2b59] px-4 py-2 text-xs font-bold text-white">
                  + Add
                </button>
              </form>
              <ul className="space-y-2">
                {state.budget.map((b) => (
                  <li key={b.id} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3.5 text-sm">
                    <span className="font-medium text-zinc-800">{b.item}</span>
                    <span className="font-mono text-xs text-zinc-600">
                      Est: {formatLkr(b.estimatedLkr * 100)} · Paid: {formatLkr(b.paidLkr * 100)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </main>

        {/* RIGHT STICKY LIVE PHONE PREVIEW */}
        <aside className="border-t border-zinc-200 bg-white p-6 lg:border-l lg:border-t-0">
          <div className="sticky top-20 flex flex-col items-center">
            <div className="mb-3 flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs">
              <span className="font-medium text-zinc-600">Live Phone Preview</span>
              <button
                type="button"
                onClick={() => setPreviewKey((k) => k + 1)}
                className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 shadow-sm hover:bg-zinc-100"
              >
                ↻ Replay
              </button>
            </div>

            <div className="w-full max-w-[320px]">
              {(() => {
                const activePreviewGuest =
                  state.guests.find((g) => g.id === previewGuestId) ?? state.guests[0];
                const previewData = activePreviewGuest
                  ? {
                      ...state.data,
                      guestName: activePreviewGuest.name,
                      guestPhone: activePreviewGuest.phone,
                      guestPartySize: activePreviewGuest.partySize,
                      guestInviteType: activePreviewGuest.inviteType,
                    }
                  : state.data;

                if (state.layoutStyle === "video-cinema") {
                  return (
                    <VideoCinemaInvitation
                      key={`cinema-${previewKey}-${state.videoCinema.themeId}-${activePreviewGuest?.id ?? "none"}`}
                      data={previewData}
                      config={state.videoCinema}
                      compact
                      enabledSections={enabledSections}
                      sectionOrder={state.sections.map((s) => s.id)}
                      dressCode={state.dressCode}
                      galleryImages={state.galleryImages}
                      contacts={state.contacts}
                    />
                  );
                }
                if (state.layoutStyle === "luxury-mobile") {
                  return (
                    <LuxuryMobileInvitation
                      key={`lux-${previewKey}-${state.templateId}-${activePreviewGuest?.id ?? "none"}`}
                      data={previewData}
                      themeId={state.templateId}
                      compact
                      enabledSections={enabledSections}
                      sectionOrder={state.sections.map((s) => s.id)}
                      dressCode={state.dressCode}
                      galleryImages={state.galleryImages}
                      contacts={state.contacts}
                    />
                  );
                }
                return (
                  <NilameInvitation
                    key={`${previewKey}-${activePreviewGuest?.id ?? "none"}`}
                    data={previewData}
                    compact
                    enabledSections={enabledSections}
                    dressCode={state.dressCode}
                    galleryImages={state.galleryImages}
                    contacts={state.contacts}
                    entryType={state.entryType}
                  />
                );
              })()}
            </div>

            {isPaid ? (
              <button
                type="button"
                onClick={() => setView("guests")}
                className="mt-5 flex w-full max-w-[320px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-emerald-700"
              >
                Unlocked · Share with Unlimited Guests →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView("guests")}
                className="mt-5 flex w-full max-w-[320px] items-center justify-center gap-2 rounded-xl bg-[#ce2b59] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-[#b02047]"
              >
                Pay {formatLkr(templateFeeMinor)} &amp; Unlock Guest Share →
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  const targetPath = isPaid ? `/i/${state.publishedSlug}` : "/i/demo";
                  void navigator.clipboard.writeText(`${window.location.origin}${targetPath}`);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }
              }}
              className="mt-2.5 w-full max-w-[320px] rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
            >
              {copiedLink
                ? "✓ Copied Invitation Link!"
                : isPaid
                  ? `Copy Unique Link (/i/${state.publishedSlug})`
                  : "Copy Preview Demo Link (/i/demo)"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
