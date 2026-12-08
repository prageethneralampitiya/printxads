"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  addEventTier,
  cancelAdminBooking,
  createAdminEvent,
  deleteEventTier,
  fetchAdminBookings,
  fetchAdminEvents,
  fetchAdminEventStats,
  fetchOrganizers,
  reconcilePayment,
  releaseExpiredHolds,
  togglePublishEvent,
  updateAdminEvent,
  updateEventTier,
  type AdminBooking,
  type AdminEvent,
  type AdminEventStats,
  type Organizer,
} from "@/lib/admin-api";
import { normalizeWhatsAppPhone } from "@/lib/events-r2";
import { formatDate, formatLkr } from "@/lib/format";
import { uploadMediaFile } from "@/lib/storage-client";
import { AdminModal, ToastBanner } from "../AdminUi";

type BookingFilter = "ALL" | "PENDING" | "CONFIRMED" | "CANCELLED";

function buildBookingWhatsAppUrl(b: AdminBooking): string {
  const phone = normalizeWhatsAppPhone(b.buyerWhatsapp);
  const ticketCodes = b.tickets.map((t) => t.code).join(", ");
  const msg = [
    `*PRINT X ADS.LK — TICKET CONFIRMED*`,
    ``,
    `Hi ${b.buyerName}, your payment has been verified and your tickets are confirmed!`,
    ``,
    `Event: *${b.event.title}*`,
    `Venue: ${b.event.venue}`,
    `Booking Ref: ${b.reference}`,
    `Total Paid: LKR ${(b.totalMinor / 100).toLocaleString("en-LK")}`,
    ``,
    `*Ticket Code(s):*`,
    ticketCodes || b.reference,
  ].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [organizers, setOrganizers] = useState<Organizer[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string>("");

  const [tab, setTab] = useState<"PAYMENTS" | "EVENTS">("EVENTS");
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>("PENDING");
  const [eventIdFilter, setEventIdFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [actionBusyId, setActionBusyId] = useState<string>("");

  // Event Stats Modal
  const [statsModal, setStatsModal] = useState<AdminEventStats | null>(null);

  // Create / Edit Event modal
  const [showCreate, setShowCreate] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AdminEvent | null>(null);
  const [cTitle, setCTitle] = useState("");
  const [cSlug, setCSlug] = useState("");
  const [cOrganizerId, setCOrganizerId] = useState("");
  const [cDate, setCDate] = useState("2026-12-28T19:00");
  const [cVenue, setCVenue] = useState("");
  const [cCity, setCCity] = useState("Colombo");
  const [cSummary, setCSummary] = useState("");
  const [cImageUrl, setCImageUrl] = useState("");
  const [cPublished, setCPublished] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cardImageBusyId, setCardImageBusyId] = useState("");
  const [cTiers, setCTiers] = useState<
    Array<{ id?: string; code: string; name: string; priceLkr: string; capacity: string; perOrderMax: string }>
  >([
    { code: "GA", name: "General Admission", priceLkr: "2500", capacity: "100", perOrderMax: "8" },
    { code: "VIP", name: "VIP Pass", priceLkr: "6000", capacity: "30", perOrderMax: "6" },
  ]);
  const [saving, setSaving] = useState(false);

  function toLocalDateTimeInput(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "2026-12-28T19:00";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [evList, bkList, orgList] = await Promise.all([
        fetchAdminEvents(),
        fetchAdminBookings(),
        fetchOrganizers().catch(() => [] as Organizer[]),
      ]);
      setEvents(evList);
      setBookings(bkList);
      setOrganizers(orgList);
      if (!cOrganizerId && orgList[0]) {
        setCOrganizerId(orgList[0].id);
      }
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load events and bookings from backend.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreateModal() {
    setEditingEvent(null);
    setCTitle("");
    setCSlug("");
    setCOrganizerId(organizers[0]?.id ?? "");
    setCDate("2026-12-28T19:00");
    setCVenue("");
    setCCity("Colombo");
    setCSummary("");
    setCImageUrl("");
    setCPublished(true);
    setCTiers([
      { code: "GA", name: "General Admission", priceLkr: "2500", capacity: "100", perOrderMax: "8" },
      { code: "VIP", name: "VIP Pass", priceLkr: "6000", capacity: "30", perOrderMax: "6" },
    ]);
    setShowCreate(true);
  }

  function openEditModal(ev: AdminEvent) {
    setEditingEvent(ev);
    setCTitle(ev.title);
    setCSlug(ev.slug);
    setCOrganizerId(ev.organizerId);
    setCDate(toLocalDateTimeInput(ev.startsAt));
    setCVenue(ev.venue);
    setCCity(ev.city);
    setCSummary(ev.summary);
    setCImageUrl(ev.imageUrl ?? "");
    setCPublished(ev.isPublished);
    setCTiers(
      ev.tiers.map((t) => ({
        id: t.id,
        code: t.code,
        name: t.name,
        priceLkr: String(t.priceMinor / 100),
        capacity: String(t.capacity),
        perOrderMax: String(t.perOrderMax),
      })),
    );
    setShowCreate(true);
  }

  async function handleQuickImageChange(ev: AdminEvent, file: File) {
    setCardImageBusyId(ev.id);
    try {
      const uploaded = await uploadMediaFile(file, "events");
      await updateAdminEvent(ev.id, { imageUrl: uploaded.url });
      setToast({ msg: `Updated cover image for "${ev.title}".`, type: "success" });
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Image update failed.", type: "error" });
    } finally {
      setCardImageBusyId("");
    }
  }

  async function handleTogglePublish(ev: AdminEvent) {
    setActionBusyId(ev.id);
    try {
      await togglePublishEvent(ev.id, !ev.isPublished);
      setToast({
        msg: `"${ev.title}" is now ${!ev.isPublished ? "published" : "unpublished"}.`,
        type: "success",
      });
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Publish toggle failed.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  async function handleShowStats(ev: AdminEvent) {
    setActionBusyId(ev.id);
    try {
      const stats = await fetchAdminEventStats(ev.id);
      setStatsModal(stats);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Could not load event stats.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  async function handleReleaseHolds() {
    setActionBusyId("release-holds");
    try {
      const res = await releaseExpiredHolds();
      setToast({
        msg: `Released ${res.released} expired hold(s) and restored inventory.`,
        type: "success",
      });
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to release holds.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!cTitle.trim() || !cVenue.trim() || !cSummary.trim()) {
      setToast({ msg: "Title, venue, and summary are required.", type: "error" });
      return;
    }
    const isoDate = new Date(cDate).toISOString();
    setSaving(true);
    try {
      if (editingEvent) {
        await updateAdminEvent(editingEvent.id, {
          title: cTitle.trim(),
          startsAt: isoDate,
          venue: cVenue.trim(),
          city: cCity.trim() || "Colombo",
          summary: cSummary.trim(),
          imageUrl: cImageUrl.trim() || "",
          isPublished: cPublished,
        });

        // Sync tiers (update existing, add new, delete removed)
        const keptIds = new Set(cTiers.filter((t) => t.id).map((t) => t.id!));
        for (const existing of editingEvent.tiers) {
          if (!keptIds.has(existing.id)) {
            await deleteEventTier(existing.id);
          }
        }
        for (const t of cTiers) {
          const priceMinor = Math.max(100, Math.round(Number(t.priceLkr || 0) * 100));
          const capacity = Math.max(1, Math.round(Number(t.capacity || 1)));
          const perOrderMax = Math.min(50, Math.max(1, Math.round(Number(t.perOrderMax || 8))));
          if (t.id) {
            await updateEventTier(t.id, {
              name: t.name.trim(),
              priceMinor,
              capacity,
              perOrderMax,
            });
          } else {
            await addEventTier(editingEvent.id, {
              code: (t.code || t.name.slice(0, 6)).toUpperCase().replace(/[^A-Z0-9_-]/g, "") || "TIER",
              name: t.name.trim(),
              priceMinor,
              capacity,
              perOrderMax,
            });
          }
        }
        setToast({ msg: `Event "${cTitle.trim()}" updated in PostgreSQL.`, type: "success" });
      } else {
        if (!cOrganizerId) {
          throw new Error("Please select an organizer (create one under Settings if none exist).");
        }
        const slug = (cSlug.trim() || cTitle.trim())
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        await createAdminEvent({
          title: cTitle.trim(),
          slug,
          organizerId: cOrganizerId,
          startsAt: isoDate,
          venue: cVenue.trim(),
          city: cCity.trim() || "Colombo",
          summary: cSummary.trim(),
          imageUrl: cImageUrl.trim() || undefined,
          isPublished: cPublished,
          tiers: cTiers.map((t, idx) => ({
            code: (t.code || `T${idx + 1}`).toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
            name: t.name.trim(),
            priceMinor: Math.max(100, Math.round(Number(t.priceLkr || 0) * 100)),
            capacity: Math.max(1, Math.round(Number(t.capacity || 1))),
            perOrderMax: Math.min(50, Math.max(1, Math.round(Number(t.perOrderMax || 8)))),
          })),
        });
        setToast({ msg: `Event "${cTitle.trim()}" created in PostgreSQL.`, type: "success" });
      }
      setShowCreate(false);
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to save event.", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmBooking(b: AdminBooking) {
    const pendingPayment = b.payments.find(
      (p) => p.status === "MANUAL_REVIEW" || p.status === "PENDING",
    );
    if (!pendingPayment) {
      setToast({ msg: "No pending payment found for this booking.", type: "error" });
      return;
    }
    setActionBusyId(b.id);
    try {
      await reconcilePayment(pendingPayment.id);
      const waUrl = buildBookingWhatsAppUrl(b);
      setLastWhatsappUrl(waUrl);
      setToast({ msg: `Booking ${b.reference} confirmed!`, type: "success" });
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Confirmation failed.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  async function handleCancelBooking(b: AdminBooking) {
    setActionBusyId(b.id);
    try {
      await cancelAdminBooking(b.id);
      setToast({ msg: `Booking ${b.reference} cancelled and tickets restored.`, type: "success" });
      await loadAll();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Cancellation failed.", type: "error" });
    } finally {
      setActionBusyId("");
    }
  }

  const pendingCount = bookings.filter(
    (b) => b.status === "PENDING_MANUAL_REVIEW" || b.status === "PENDING_PAYMENT",
  ).length;

  const filteredBookings = bookings.filter((b) => {
    if (eventIdFilter !== "ALL" && b.eventId !== eventIdFilter) return false;
    if (
      bookingFilter === "PENDING" &&
      b.status !== "PENDING_MANUAL_REVIEW" &&
      b.status !== "PENDING_PAYMENT"
    ) {
      return false;
    }
    if (bookingFilter === "CONFIRMED" && b.status !== "CONFIRMED") return false;
    if (bookingFilter === "CANCELLED" && b.status !== "CANCELLED" && b.status !== "REFUNDED") {
      return false;
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        b.reference.toLowerCase().includes(q) ||
        b.buyerName.toLowerCase().includes(q) ||
        b.buyerEmail.toLowerCase().includes(q) ||
        b.buyerWhatsapp.toLowerCase().includes(q) ||
        b.event.title.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Events &amp; Ticketing Control
          </h1>
          <p className="text-sm text-slate-500">
            Manage published/draft events, ticket tiers, inventory holds, and payment confirmations in PostgreSQL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={actionBusyId === "release-holds"}
            onClick={() => void handleReleaseHolds()}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {actionBusyId === "release-holds" ? "Releasing..." : "Release Expired Holds"}
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            + Create Event
          </button>
        </div>
      </div>

      <ToastBanner
        message={toast.msg}
        type={toast.type}
        onDismiss={() => setToast({ msg: "", type: "success" })}
      />

      {lastWhatsappUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <span>Booking confirmed! Send the buyer their WhatsApp confirmation message:</span>
          <a
            href={lastWhatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
          >
            Open WhatsApp
          </a>
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab("EVENTS")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            tab === "EVENTS"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Events &amp; Tiers ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("PAYMENTS")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            tab === "PAYMENTS"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Pending &amp; Bookings ({pendingCount} pending)
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading events from PostgreSQL...
        </div>
      ) : tab === "EVENTS" ? (
        events.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No events found. Click &ldquo;+ Create Event&rdquo; to publish your first event.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {events.map((ev) => {
              const totalCap = ev.tiers.reduce((s, t) => s + t.capacity, 0);
              const totalAvail = ev.tiers.reduce((s, t) => s + t.available, 0);
              return (
                <div
                  key={ev.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              ev.isPublished
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {ev.isPublished ? "Published" : "Draft"}
                          </span>
                          <span className="text-xs text-slate-400">{ev.organizer.name}</span>
                        </div>
                        <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                          {ev.title}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {formatDate(ev.startsAt)} · {ev.venue}, {ev.city}
                        </p>
                      </div>
                      <Link
                        href={`/events/${ev.slug}`}
                        target="_blank"
                        className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Public page ↗
                      </Link>
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                      <div className="flex justify-between font-semibold text-slate-700">
                        <span>Inventory</span>
                        <span>
                          {totalAvail} / {totalCap} available
                        </span>
                      </div>
                      {ev.tiers.map((t) => (
                        <div key={t.id} className="flex justify-between text-slate-600">
                          <span>
                            {t.name} ({t.code})
                          </span>
                          <span>
                            {formatLkr(t.priceMinor)} · {t.available}/{t.capacity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => openEditModal(ev)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit &amp; Tiers
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyId === ev.id}
                      onClick={() => void handleTogglePublish(ev)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {ev.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyId === ev.id}
                      onClick={() => void handleShowStats(ev)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Stats
                    </button>
                    <label className="ml-auto cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50">
                      {cardImageBusyId === ev.id ? "Uploading..." : "Cover image"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleQuickImageChange(ev, file);
                        }}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["PENDING", "CONFIRMED", "CANCELLED", "ALL"] as BookingFilter[]).map((f) => (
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
                {f}
              </button>
            ))}
            <select
              value={eventIdFilter}
              onChange={(e) => setEventIdFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, buyer, email..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No bookings in this view.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => {
                const payment = b.payments[0];
                const isPending =
                  b.status === "PENDING_MANUAL_REVIEW" || b.status === "PENDING_PAYMENT";
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{b.reference}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {b.status}
                        </span>
                        <span className="text-slate-400">
                          {payment?.method ?? "CARD_GATEWAY"} · {formatLkr(b.totalMinor)}
                        </span>
                      </div>
                      <p className="font-medium text-slate-800">
                        {b.buyerName} · {b.buyerEmail} · {b.buyerWhatsapp}
                      </p>
                      <p className="text-slate-500">
                        {b.event.title} · {b.tickets.length} ticket(s)
                      </p>
                      {payment?.receiptUrl && (
                        <p>
                          Receipt:{" "}
                          <a
                            href={payment.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-700 underline"
                          >
                            View uploaded receipt ↗
                          </a>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending && (
                        <>
                          <button
                            type="button"
                            disabled={actionBusyId === b.id}
                            onClick={() => void handleConfirmBooking(b)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {actionBusyId === b.id ? "Working..." : "Confirm Payment"}
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === b.id}
                            onClick={() => void handleCancelBooking(b)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {b.status === "CONFIRMED" && (
                        <a
                          href={buildBookingWhatsAppUrl(b)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          WhatsApp ↗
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

      {statsModal && (
        <AdminModal title={`Stats: ${statsModal.title}`} onClose={() => setStatsModal(null)}>
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-500">Total Bookings</p>
                <p className="mt-1 text-lg font-bold text-slate-900">{statsModal.totalBookings}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-500">Confirmed</p>
                <p className="mt-1 text-lg font-bold text-emerald-700">
                  {statsModal.confirmedBookings}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-500">Confirmed Revenue</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formatLkr(statsModal.confirmedRevenueMinor)}
                </p>
              </div>
            </div>
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Tier</th>
                  <th className="px-3 py-2 text-right">Capacity</th>
                  <th className="px-3 py-2 text-right">Sold/Held</th>
                  <th className="px-3 py-2 text-right">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statsModal.tiers.map((t) => (
                  <tr key={t.name}>
                    <td className="px-3 py-2 font-medium text-slate-800">{t.name}</td>
                    <td className="px-3 py-2 text-right">{t.capacity}</td>
                    <td className="px-3 py-2 text-right font-semibold text-emerald-700">{t.sold}</td>
                    <td className="px-3 py-2 text-right">{t.available}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminModal>
      )}

      {showCreate && (
        <AdminModal
          title={editingEvent ? `Edit Event: ${editingEvent.title}` : "Create New Event"}
          onClose={() => setShowCreate(false)}
        >
          <form onSubmit={(e) => void handleSaveEvent(e)} className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-700">Event Title *</span>
                <input
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">URL Slug</span>
                <input
                  disabled={Boolean(editingEvent)}
                  value={cSlug}
                  onChange={(e) => setCSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-100"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-700">Organizer *</span>
                <select
                  disabled={Boolean(editingEvent)}
                  value={cOrganizerId}
                  onChange={(e) => setCOrganizerId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-100"
                >
                  {organizers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Date &amp; Time *</span>
                <input
                  type="datetime-local"
                  required
                  value={cDate}
                  onChange={(e) => setCDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-700">Venue *</span>
                <input
                  required
                  value={cVenue}
                  onChange={(e) => setCVenue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">City *</span>
                <input
                  required
                  value={cCity}
                  onChange={(e) => setCCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </label>
            </div>

            <label className="block">
              <span className="font-semibold text-slate-700">Summary *</span>
              <textarea
                required
                rows={3}
                value={cSummary}
                onChange={(e) => setCSummary(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-700">Cover Image URL</span>
                <input
                  value={cImageUrl}
                  onChange={(e) => setCImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Or Upload Image</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImage}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingImage(true);
                    try {
                      const up = await uploadMediaFile(file, "events");
                      setCImageUrl(up.url);
                    } catch (err) {
                      setToast({
                        msg: err instanceof Error ? err.message : "Upload failed",
                        type: "error",
                      });
                    } finally {
                      setUploadingImage(false);
                    }
                  }}
                  className="mt-1 block w-full text-xs"
                />
              </label>
            </div>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cPublished}
                onChange={(e) => setCPublished(e.target.checked)}
              />
              <span className="font-medium text-slate-700">Publish event publicly immediately</span>
            </label>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Ticket Tiers</span>
                <button
                  type="button"
                  onClick={() =>
                    setCTiers((prev) => [
                      ...prev,
                      {
                        code: `T${prev.length + 1}`,
                        name: "New Tier",
                        priceLkr: "3000",
                        capacity: "50",
                        perOrderMax: "6",
                      },
                    ])
                  }
                  className="rounded border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50"
                >
                  + Add Tier
                </button>
              </div>
              {cTiers.map((t, idx) => (
                <div key={t.id ?? idx} className="grid grid-cols-12 gap-2">
                  <input
                    value={t.code}
                    disabled={Boolean(t.id)}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, code: e.target.value } : row)),
                      )
                    }
                    placeholder="Code"
                    className="col-span-2 rounded border border-slate-200 px-2 py-1.5 disabled:bg-slate-100"
                  />
                  <input
                    value={t.name}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                      )
                    }
                    placeholder="Tier name"
                    className="col-span-4 rounded border border-slate-200 px-2 py-1.5"
                  />
                  <input
                    type="number"
                    min={1}
                    value={t.priceLkr}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, priceLkr: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="LKR"
                    className="col-span-2 rounded border border-slate-200 px-2 py-1.5"
                  />
                  <input
                    type="number"
                    min={1}
                    value={t.capacity}
                    onChange={(e) =>
                      setCTiers((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, capacity: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Cap"
                    className="col-span-2 rounded border border-slate-200 px-2 py-1.5"
                  />
                  <button
                    type="button"
                    disabled={cTiers.length <= 1}
                    onClick={() => setCTiers((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-2 rounded border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : editingEvent ? "Save Changes" : "Create Event"}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
