"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EventItem, Tier } from "@/data/events";
import type { EventBooking } from "@/lib/events-r2";
import { buildWhatsAppConfirmUrl } from "@/lib/events-r2";
import { formatLkr } from "@/lib/format";
import { uploadMediaFile } from "@/lib/storage-client";

type BookingFilter = "ALL" | "PENDING" | "CONFIRMED" | "REJECTED";

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<EventBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string>("");

  const [tab, setTab] = useState<"PAYMENTS" | "EVENTS">("PAYMENTS");
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>("PENDING");
  const [eventSlugFilter, setEventSlugFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [actionBusyId, setActionBusyId] = useState<string>("");

  // Create / Edit Event modal
  const [showCreate, setShowCreate] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [cTitle, setCTitle] = useState("");
  const [cSlug, setCSlug] = useState("");
  const [cOrganizer, setCOrganizer] = useState("PRINT X ADS.LK");
  const [cDate, setCDate] = useState("2026-12-28T19:00");
  const [cVenue, setCVenue] = useState("");
  const [cCity, setCCity] = useState("Colombo");
  const [cSummary, setCSummary] = useState("");
  const [cImageUrl, setCImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cardImageBusySlug, setCardImageBusySlug] = useState("");
  const [cTiers, setCTiers] = useState<
    Array<{ id?: string; name: string; priceLkr: string; available: string; perOrderMax: string }>
  >([
    { name: "General Admission", priceLkr: "2500", available: "100", perOrderMax: "8" },
    { name: "VIP Pass", priceLkr: "6000", available: "30", perOrderMax: "6" },
  ]);
  const [creating, setCreating] = useState(false);

  function toLocalDateTimeInput(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "2026-12-28T19:00";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function openCreateModal() {
    setEditingSlug(null);
    setCTitle("");
    setCSlug("");
    setCOrganizer("PRINT X ADS.LK");
    setCDate("2026-12-28T19:00");
    setCVenue("");
    setCCity("Colombo");
    setCSummary("");
    setCImageUrl("");
    setCTiers([
      { name: "General Admission", priceLkr: "2500", available: "100", perOrderMax: "8" },
      { name: "VIP Pass", priceLkr: "6000", available: "30", perOrderMax: "6" },
    ]);
    setShowCreate(true);
  }

  function openEditModal(ev: EventItem) {
    setEditingSlug(ev.slug);
    setCTitle(ev.title);
    setCSlug(ev.slug);
    setCOrganizer(ev.organizer);
    setCDate(toLocalDateTimeInput(ev.date));
    setCVenue(ev.venue);
    setCCity(ev.city);
    setCSummary(ev.summary);
    setCImageUrl(ev.imageUrl ?? "");
    setCTiers(
      ev.tiers.map((t) => ({
        id: t.id,
        name: t.name,
        priceLkr: String(t.priceMinor / 100),
        available: String(t.available),
        perOrderMax: String(t.perOrderMax),
      })),
    );
    setShowCreate(true);
  }

  async function loadAll() {
    setLoading(true);
    try {
      const res = await fetch("/api/events/store?bookings=1", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load event store");
      const data = (await res.json()) as { events: EventItem[]; bookings: EventBooking[] };
      setEvents(data.events ?? []);
      setBookings(data.bookings ?? []);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load events and bookings.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleQuickImageChange(ev: EventItem, file: File) {
    setCardImageBusySlug(ev.slug);
    try {
      const uploaded = await uploadMediaFile(file, "events");
      const updatedEvent: EventItem = { ...ev, imageUrl: uploaded.url };
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_event", event: updatedEvent }),
      });
      const payload = (await res.json()) as { ok?: boolean; events?: EventItem[]; error?: string };
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Could not update event image");
      }
      if (payload.events) setEvents(payload.events);
      setToast({ msg: `Cover image updated for "${ev.title}"!`, type: "success" });
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to update event image.",
        type: "error",
      });
    } finally {
      setCardImageBusySlug("");
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    const slug =
      editingSlug ??
      (cSlug || cTitle)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    if (!slug || !cTitle.trim()) {
      setToast({ msg: "Event title is required.", type: "error" });
      return;
    }

    const tiers: Tier[] = cTiers
      .filter((t) => t.name.trim())
      .map((t, idx) => ({
        id: t.id || `${slug}-tier-${idx + 1}`,
        name: t.name.trim(),
        priceMinor: Math.max(0, Math.round(Number(t.priceLkr || 0) * 100)),
        available: Math.max(0, Math.floor(Number(t.available || 0))),
        perOrderMax: Math.max(1, Math.floor(Number(t.perOrderMax || 8))),
      }));

    if (tiers.length === 0) {
      setToast({ msg: "Add at least one ticket tier.", type: "error" });
      return;
    }

    const newEvent: EventItem = {
      slug,
      title: cTitle.trim(),
      organizer: cOrganizer.trim() || "PRINT X ADS.LK",
      date: new Date(cDate).toISOString(),
      venue: cVenue.trim() || "TBA",
      city: cCity.trim() || "Colombo",
      summary: cSummary.trim() || "Live event booking powered by PRINT X ADS.LK.",
      imageUrl: cImageUrl.trim() || undefined,
      tiers,
    };

    setCreating(true);
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_event", event: newEvent }),
      });
      const payload = (await res.json()) as { ok?: boolean; events?: EventItem[]; error?: string };
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Could not create event");
      }
      if (payload.events) setEvents(payload.events);
      const wasEditing = Boolean(editingSlug);
      setShowCreate(false);
      setEditingSlug(null);
      setCTitle("");
      setCSlug("");
      setCVenue("");
      setCSummary("");
      setCImageUrl("");
      setToast({
        msg: wasEditing
          ? `Event "${newEvent.title}" updated!`
          : `Event "${newEvent.title}" created and published live!`,
        type: "success",
      });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to create event.", type: "error" });
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmBooking(booking: EventBooking) {
    setActionBusyId(booking.id);
    setLastWhatsappUrl("");
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_booking", bookingId: booking.id }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        booking?: EventBooking;
        whatsappUrl?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok || !payload.booking) {
        throw new Error(payload.error || "Confirmation failed");
      }

      const waUrl = payload.whatsappUrl || buildWhatsAppConfirmUrl(payload.booking);
      setLastWhatsappUrl(waUrl);
      setToast({
        msg: `Confirmed ${payload.booking.id} (${payload.booking.ticketIds.join(", ")}). Confirmation email sent & WhatsApp opened.`,
        type: "success",
      });

      // Automatically open WhatsApp link to registered phone with buyer name & unique Ticket ID(s)
      window.open(waUrl, "_blank", "noopener,noreferrer");
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to confirm booking.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  async function handleRejectBooking(booking: EventBooking) {
    setActionBusyId(booking.id);
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject_booking", bookingId: booking.id }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Rejection failed");
      }
      setToast({
        msg: `Booking ${booking.id} rejected and remaining tickets restored atomically.`,
        type: "success",
      });
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to reject booking.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  const pendingCount = bookings.filter(
    (b) => b.status === "WAITING_CONFIRMATION" || b.status === "PAYMENT_RECEIVED_PENDING_CONFIRM",
  ).length;

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === "PENDING") {
      if (b.status !== "WAITING_CONFIRMATION" && b.status !== "PAYMENT_RECEIVED_PENDING_CONFIRM") {
        return false;
      }
    } else if (bookingFilter === "CONFIRMED" && b.status !== "CONFIRMED") {
      return false;
    } else if (bookingFilter === "REJECTED" && b.status !== "REJECTED") {
      return false;
    }
    if (eventSlugFilter !== "ALL" && b.eventSlug !== eventSlugFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        b.id.toLowerCase().includes(q) ||
        b.buyerName.toLowerCase().includes(q) ||
        b.buyerEmail.toLowerCase().includes(q) ||
        b.buyerPhone.toLowerCase().includes(q) ||
        b.eventTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Events &amp; Ticket Payment Confirmations
          </h1>
          <p className="text-sm text-slate-500">
            Create live events, verify bank receipts / card payments, issue Unique Ticket IDs, and auto-open WhatsApp.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + Create New Event
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span>{toast.msg}</span>
          <div className="flex items-center gap-2">
            {lastWhatsappUrl && (
              <a
                href={lastWhatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Open WhatsApp Message
              </a>
            )}
            <button type="button" onClick={() => setToast(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab("PAYMENTS")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            tab === "PAYMENTS"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Confirm Payments ({pendingCount} pending)
        </button>
        <button
          type="button"
          onClick={() => setTab("EVENTS")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            tab === "EVENTS"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          All Events ({events.length})
        </button>
      </div>

      {tab === "PAYMENTS" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {(["PENDING", "CONFIRMED", "REJECTED", "ALL"] as BookingFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setBookingFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  bookingFilter === f
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {f === "PENDING" ? `Pending (${pendingCount})` : f}
              </button>
            ))}

            <select
              value={eventSlugFilter}
              onChange={(e) => setEventSlugFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Events</option>
              {events.map((ev) => (
                <option key={ev.slug} value={ev.slug}>
                  {ev.title}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, buyer name, phone, email..."
              className="min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
            />
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading bookings...
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No event bookings match this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => {
                const isPending =
                  b.status === "WAITING_CONFIRMATION" || b.status === "PAYMENT_RECEIVED_PENDING_CONFIRM";
                const busy = actionBusyId === b.id;
                const waUrl = b.status === "CONFIRMED" ? buildWhatsAppConfirmUrl(b) : "";
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">{b.id}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              b.status === "CONFIRMED"
                                ? "bg-emerald-100 text-emerald-800"
                                : b.status === "REJECTED"
                                  ? "bg-red-100 text-red-700"
                                  : b.status === "PAYMENT_RECEIVED_PENDING_CONFIRM"
                                    ? "bg-sky-100 text-sky-800"
                                    : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {b.status === "PAYMENT_RECEIVED_PENDING_CONFIRM"
                              ? "Card Money Received · Pending Check"
                              : b.status === "WAITING_CONFIRMATION"
                                ? "Bank Transfer · Waiting Confirm"
                                : b.status}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(b.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-800">{b.eventTitle}</p>
                        <p className="text-xs text-slate-600">
                          Buyer: <strong>{b.buyerName}</strong> · {b.buyerPhone} · {b.buyerEmail}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-bold text-slate-900">{formatLkr(b.totalMinor)}</p>
                        <p className="text-xs text-slate-500">
                          {b.paymentMethod === "CARD_SANDBOX" ? "Card Payment" : "Bank Transfer"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                      {b.lines.map((l) => (
                        <span key={l.tierId} className="rounded bg-slate-100 px-2 py-1 font-medium">
                          {l.tierName} × {l.qty} ({formatLkr(l.lineTotalMinor)})
                        </span>
                      ))}
                    </div>

                    {b.receiptUrl && (
                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <span className="font-semibold text-slate-700">Bank Receipt: </span>
                        <a
                          href={b.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-700 underline break-all"
                        >
                          {b.receiptUrl}
                        </a>
                      </div>
                    )}

                    {b.ticketIds.length > 0 && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                        <span className="font-semibold">Unique Ticket ID(s): </span>
                        <span className="font-mono font-bold">{b.ticketIds.join(", ")}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isPending && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleConfirmBooking(b)}
                            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {busy ? "Confirming..." : "Confirm Payment & Open WhatsApp"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRejectBooking(b)}
                            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            Reject &amp; Restore Tickets
                          </button>
                        </>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Re-open WhatsApp Message
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "EVENTS" && (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <div key={ev.slug} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-slate-100 bg-slate-100">
                <img
                  src={ev.imageUrl || "/images/event-live.jpg"}
                  alt={ev.title}
                  className="h-full w-full object-cover"
                />
                <label className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-slate-900/85 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur hover:bg-slate-900">
                  {cardImageBusySlug === ev.slug ? "Uploading..." : "Change Image"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={cardImageBusySlug === ev.slug}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleQuickImageChange(ev, file);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">{ev.title}</h2>
                  <p className="text-xs text-slate-500">
                    {new Date(ev.date).toLocaleString()} · {ev.venue}, {ev.city}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(ev)}
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Edit Event
                  </button>
                  <Link
                    href={`/events/${ev.slug}`}
                    target="_blank"
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View Live ↗
                  </Link>
                </div>
              </div>
              <p className="text-xs text-slate-600">{ev.summary}</p>
              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2 text-xs">
                {ev.tiers.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-1.5">
                    <span className="font-medium text-slate-800">{t.name}</span>
                    <span className="text-slate-600">
                      {formatLkr(t.priceMinor)} · <strong>{t.available}</strong> remaining
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateEvent}
            className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {editingSlug ? "Edit Event" : "Create New Event"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setEditingSlug(null);
                }}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Event Title *</label>
                <input
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Colombo Live Concert 2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Slug {editingSlug ? "(locked)" : "(optional)"}
                </label>
                <input
                  value={cSlug}
                  disabled={Boolean(editingSlug)}
                  onChange={(e) => setCSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Organizer</label>
                <input
                  value={cOrganizer}
                  onChange={(e) => setCOrganizer(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={cDate}
                  onChange={(e) => setCDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input
                  required
                  value={cCity}
                  onChange={(e) => setCCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Venue *</label>
                <input
                  required
                  value={cVenue}
                  onChange={(e) => setCVenue(e.target.value)}
                  placeholder="Nelum Pokuna Theatre"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Summary</label>
                <textarea
                  rows={2}
                  value={cSummary}
                  onChange={(e) => setCSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Event Cover Image (shown in Events card grid)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <img
                    src={cImageUrl || "/images/event-live.jpg"}
                    alt="Event preview"
                    className="h-14 w-24 rounded-lg border border-slate-200 object-cover"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingImage(true);
                      try {
                        const res = await uploadMediaFile(file, "events");
                        setCImageUrl(res.url);
                      } catch (err) {
                        setToast({
                          msg: err instanceof Error ? err.message : "Failed to upload cover image.",
                          type: "error",
                        });
                      } finally {
                        setUploadingImage(false);
                      }
                    }}
                    className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
                  />
                  {uploadingImage && <span className="text-xs text-sky-700">Uploading...</span>}
                  {cImageUrl && (
                    <button
                      type="button"
                      onClick={() => setCImageUrl("")}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Reset to default
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={cImageUrl}
                  onChange={(e) => setCImageUrl(e.target.value)}
                  placeholder="Or paste an image URL (https://...)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Ticket Tiers
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCTiers((prev) => [
                      ...prev,
                      { name: "Balcony", priceLkr: "1500", available: "50", perOrderMax: "6" },
                    ])
                  }
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  + Add Tier
                </button>
              </div>
              <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_28px] gap-2 px-0.5 text-[11px] font-semibold text-slate-500">
                <span>Tier Name</span>
                <span>Price (LKR)</span>
                <span>Capacity</span>
                <span>Max / Order</span>
                <span />
              </div>
              {cTiers.map((t, idx) => (
                <div key={idx} className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_28px] items-center gap-2">
                  <input
                    placeholder="Tier name"
                    value={t.name}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                      )
                    }
                    className="min-w-0 w-full rounded border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Price LKR"
                    value={t.priceLkr}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, priceLkr: e.target.value } : row)),
                      )
                    }
                    className="min-w-0 w-full rounded border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Capacity"
                    value={t.available}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, available: e.target.value } : row)),
                      )
                    }
                    className="min-w-0 w-full rounded border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Max/order"
                    value={t.perOrderMax}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, perOrderMax: e.target.value } : row)),
                      )
                    }
                    className="min-w-0 w-full rounded border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    aria-label="Remove tier"
                    disabled={cTiers.length <= 1}
                    onClick={() =>
                      setCTiers((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="h-7 w-7 rounded border border-slate-200 text-xs font-semibold text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating || uploadingImage}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {creating ? "Saving..." : editingSlug ? "Save Changes" : "Publish Event"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
