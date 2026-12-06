"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { EventItem } from "@/data/events";
import { buildWhatsAppConfirmUrl, type EventBooking } from "@/lib/events-r2";
import { formatDate, formatLkr } from "@/lib/format";
import { AdminModal, ToastBanner } from "../AdminUi";

function BookingsContent() {
  const searchParams = useSearchParams();
  const [bookings, setBookings] = useState<EventBooking[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [selected, setSelected] = useState<EventBooking | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/events/store?bookings=1", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load bookings.");
      const data = (await res.json()) as { events: EventItem[]; bookings: EventBooking[] };
      setEvents(data.events ?? []);
      setBookings(data.bookings ?? []);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load bookings.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleConfirm(b: EventBooking) {
    setBusy(true);
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_booking", bookingId: b.id }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        booking?: EventBooking;
        whatsappUrl?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok || !payload.booking) {
        throw new Error(payload.error || "Failed to confirm booking");
      }
      const waUrl = payload.whatsappUrl || buildWhatsAppConfirmUrl(payload.booking);
      setSelected(payload.booking);
      setToast({
        msg: `Booking ${payload.booking.id} confirmed! Ticket IDs issued & WhatsApp opened.`,
        type: "success",
      });
      window.open(waUrl, "_blank", "noopener,noreferrer");
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Action failed", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleReject(b: EventBooking) {
    setBusy(true);
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject_booking", bookingId: b.id }),
      });
      const payload = (await res.json()) as { ok?: boolean; booking?: EventBooking; error?: string };
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Failed to reject booking");
      }
      setSelected(null);
      setToast({ msg: `Booking ${b.id} rejected and tickets restored.`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Action failed", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  const filtered = bookings.filter((b) => {
    if (eventFilter && b.eventSlug !== eventFilter) return false;
    if (statusFilter && b.status !== statusFilter) return false;
    if (paymentFilter && b.paymentMethod !== paymentFilter) return false;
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Event Bookings</h1>
          <p className="text-sm text-slate-500">
            View all guest ticket bookings across events, filter by Card vs Bank Transfer, and inspect receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      <ToastBanner
        message={toast.msg}
        type={toast.type}
        onDismiss={() => setToast({ msg: "", type: "success" })}
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search ref, buyer, email, phone..."
          className="min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        />
        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Events</option>
          {events.map((ev) => (
            <option key={ev.slug} value={ev.slug}>
              {ev.title}
            </option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Payment Methods</option>
          <option value="BANK_TRANSFER">Bank Transfer</option>
          <option value="CARD_SANDBOX">Card Payment</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="WAITING_CONFIRMATION">Waiting Transfer Check</option>
          <option value="PAYMENT_RECEIVED_PENDING_CONFIRM">Card Received · Verify</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading bookings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No bookings match the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Booking Ref</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{b.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{b.buyerName}</p>
                    <p className="text-slate-500">{b.buyerPhone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{b.eventTitle}</p>
                    <p className="text-slate-400">{formatDate(b.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    {b.paymentMethod === "CARD_SANDBOX" ? "Card Payment" : "Bank Transfer"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        b.status === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-800"
                          : b.status === "REJECTED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {formatLkr(b.totalMinor)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(b)}
                      className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <AdminModal
          title={`Booking ${selected.id}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-3 text-xs">
            <p>
              <strong>Buyer:</strong> {selected.buyerName} ({selected.buyerEmail}, {selected.buyerPhone})
            </p>
            <p>
              <strong>Event:</strong> {selected.eventTitle} — {selected.eventVenue}, {selected.eventCity}
            </p>
            <p>
              <strong>Payment Method:</strong>{" "}
              {selected.paymentMethod === "CARD_SANDBOX" ? "Card Payment" : "Bank Transfer"}
            </p>
            {selected.receiptUrl && (
              <p>
                <strong>Bank Receipt:</strong>{" "}
                <a
                  href={selected.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-700 underline break-all"
                >
                  {selected.receiptUrl}
                </a>
              </p>
            )}
            <div className="rounded-lg border border-slate-200 p-3 space-y-1">
              {selected.lines.map((l) => (
                <div key={l.tierId} className="flex justify-between">
                  <span>
                    {l.tierName} × {l.qty}
                  </span>
                  <span className="font-semibold">{formatLkr(l.lineTotalMinor)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold">
                <span>Total</span>
                <span>{formatLkr(selected.totalMinor)}</span>
              </div>
            </div>

            {selected.ticketIds.length > 0 && (
              <div className="rounded-lg bg-emerald-50 p-3 font-mono font-bold text-emerald-800">
                Ticket ID(s): {selected.ticketIds.join(", ")}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {(selected.status === "WAITING_CONFIRMATION" ||
                selected.status === "PAYMENT_RECEIVED_PENDING_CONFIRM") && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleConfirm(selected)}
                    className="rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Confirm &amp; Open WhatsApp
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleReject(selected)}
                    className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject &amp; Restore
                  </button>
                </>
              )}
              {selected.status === "CONFIRMED" && (
                <a
                  href={buildWhatsAppConfirmUrl(selected)}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800"
                >
                  Open WhatsApp ↗
                </a>
              )}
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading bookings...</div>}>
      <BookingsContent />
    </Suspense>
  );
}
