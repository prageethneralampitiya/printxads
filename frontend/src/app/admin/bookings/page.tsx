"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  cancelAdminBooking,
  fetchAdminBookings,
  fetchAdminEvents,
  reconcilePayment,
  refundPayment,
  type AdminBooking,
  type AdminEvent,
} from "@/lib/admin-api";
import { normalizeWhatsAppPhone } from "@/lib/events-r2";
import { formatDate, formatLkr } from "@/lib/format";
import { AdminModal, ToastBanner } from "../AdminUi";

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

function statusBadgeClass(status: AdminBooking["status"]): string {
  if (status === "CONFIRMED") return "bg-emerald-100 text-emerald-800";
  if (status === "CANCELLED" || status === "REFUNDED") return "bg-red-100 text-red-700";
  return "bg-amber-100 text-amber-800";
}

function BookingsContent() {
  const searchParams = useSearchParams();
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [selected, setSelected] = useState<AdminBooking | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [evList, bkList] = await Promise.all([
        fetchAdminEvents(),
        fetchAdminBookings(),
      ]);
      setEvents(evList);
      setBookings(bkList);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load bookings from backend.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleConfirm(b: AdminBooking) {
    const pendingPayment = b.payments.find(
      (p) => p.status === "MANUAL_REVIEW" || p.status === "PENDING",
    );
    if (!pendingPayment) {
      setToast({ msg: "No pending payment found to verify for this booking.", type: "error" });
      return;
    }
    setBusy(true);
    try {
      await reconcilePayment(pendingPayment.id);
      const waUrl = buildBookingWhatsAppUrl(b);
      setToast({
        msg: `Booking ${b.reference} confirmed in PostgreSQL!`,
        type: "success",
      });
      window.open(waUrl, "_blank", "noopener,noreferrer");
      await load();
      setSelected(null);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Confirmation failed", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(b: AdminBooking) {
    setBusy(true);
    try {
      await cancelAdminBooking(b.id);
      setSelected(null);
      setToast({ msg: `Booking ${b.reference} cancelled and tickets restored.`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Cancellation failed", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleRefund(b: AdminBooking) {
    const captured = b.payments.find((p) => p.status === "CAPTURED");
    if (!captured) {
      setToast({ msg: "No captured payment found to refund.", type: "error" });
      return;
    }
    setBusy(true);
    try {
      await refundPayment(captured.id);
      setSelected(null);
      setToast({
        msg: `Booking ${b.reference} refunded, reversing ledger entries posted, and tickets restored.`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Refund failed", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  const filtered = bookings.filter((b) => {
    const primaryMethod = b.payments[0]?.method ?? "CARD_GATEWAY";
    if (eventFilter && b.eventId !== eventFilter) return false;
    if (statusFilter && b.status !== statusFilter) return false;
    if (paymentFilter && primaryMethod !== paymentFilter) return false;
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Event Bookings</h1>
          <p className="text-sm text-slate-500">
            View all guest ticket bookings from PostgreSQL, filter by Card vs Bank Transfer, inspect receipts, and verify payments.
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
            <option key={ev.id} value={ev.id}>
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
          <option value="CARD_GATEWAY">Card Payment</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="PENDING_MANUAL_REVIEW">Pending Bank Review</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="REFUNDED">Refunded</option>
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
              {filtered.map((b) => {
                const primaryPayment = b.payments[0];
                return (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{b.reference}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{b.buyerName}</p>
                      <p className="text-slate-500">{b.buyerWhatsapp}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{b.event.title}</p>
                      <p className="text-slate-400">{formatDate(b.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      {primaryPayment?.method === "BANK_TRANSFER" ? "Bank Transfer" : "Card Payment"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(b.status)}`}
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <AdminModal title={`Booking ${selected.reference}`} onClose={() => setSelected(null)}>
          <div className="space-y-4 text-xs">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Buyer</p>
                <p className="font-semibold text-slate-900">{selected.buyerName}</p>
                <p className="text-slate-600">{selected.buyerEmail}</p>
                <p className="text-slate-600">{selected.buyerWhatsapp}</p>
              </div>
              <div>
                <p className="text-slate-500">Event</p>
                <p className="font-semibold text-slate-900">{selected.event.title}</p>
                <p className="text-slate-600">{selected.event.venue}</p>
                <p className="text-slate-600">{formatDate(selected.event.startsAt)}</p>
              </div>
            </div>

            {selected.payments.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-800">
                  Payment: {p.method} · {p.status} · {formatLkr(p.amountMinor)}
                </p>
                {p.receiptUrl && (
                  <p className="mt-1">
                    Receipt:{" "}
                    <a
                      href={p.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all text-sky-700 underline"
                    >
                      {p.receiptUrl}
                    </a>
                  </p>
                )}
              </div>
            ))}

            <div>
              <p className="mb-1.5 font-semibold text-slate-700">Tickets ({selected.tickets.length})</p>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {selected.tickets.map((t) => (
                  <li key={t.id} className="flex items-center justify-between px-3 py-2">
                    <span className="font-mono font-semibold text-slate-900">{t.code}</span>
                    <span className="text-slate-600">{t.tier.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {t.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
              {(selected.status === "PENDING_MANUAL_REVIEW" || selected.status === "PENDING_PAYMENT") && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleConfirm(selected)}
                    className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busy ? "Processing..." : "Verify & Confirm"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCancel(selected)}
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    Cancel &amp; Restore Tickets
                  </button>
                </>
              )}
              {selected.status === "CONFIRMED" && (
                <>
                  <a
                    href={buildBookingWhatsAppUrl(selected)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
                  >
                    Open WhatsApp Confirmation
                  </a>
                  {selected.payments.some((p) => p.status === "CAPTURED") &&
                    !selected.tickets.some((t) => t.status === "CHECKED_IN") && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRefund(selected)}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        {busy ? "Refunding..." : "Refund & Reverse Ledger"}
                      </button>
                    )}
                </>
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
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading bookings...
        </div>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
