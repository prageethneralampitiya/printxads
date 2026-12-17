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
import type { StoredInvitationOrder } from "@/lib/orders-r2";
import { normalizeWhatsAppPhone } from "@/lib/events-r2";
import { formatDate, formatLkr } from "@/lib/format";
import { useAdminContext } from "../AdminShell";
import { StatCard, ToastBanner } from "../AdminUi";

type PaymentTab =
  | "PENDING_SPLIT"
  | "PENDING_TRANSFER"
  | "PENDING_CARD"
  | "CONFIRMED"
  | "CANCELLED"
  | "ALL";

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
    `*Unique Ticket Code(s):*`,
    ticketCodes || b.reference,
  ].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

function summarizeBookingLines(b: AdminBooking) {
  const grouped = new Map<
    string,
    { tierId: string; tierName: string; qty: number; lineTotalMinor: number }
  >();
  for (const tk of b.tickets) {
    const existing = grouped.get(tk.tier.id);
    if (existing) {
      existing.qty += 1;
      existing.lineTotalMinor += tk.tier.priceMinor;
    } else {
      grouped.set(tk.tier.id, {
        tierId: tk.tier.id,
        tierName: tk.tier.name,
        qty: 1,
        lineTotalMinor: tk.tier.priceMinor,
      });
    }
  }
  return Array.from(grouped.values());
}

function PaymentsContent() {
  const searchParams = useSearchParams();
  const { refreshBadge } = useAdminContext();
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [invitations, setInvitations] = useState<StoredInvitationOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState("");
  const [busyId, setBusyId] = useState("");

  const initialFilter = searchParams.get("filter");
  const [tab, setTab] = useState<PaymentTab>(
    initialFilter === "CONFIRMED" ? "CONFIRMED" : "PENDING_SPLIT",
  );
  const [eventFilter, setEventFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [evList, bkList, ordRes] = await Promise.all([
        fetchAdminEvents(),
        fetchAdminBookings(),
        fetch("/api/orders/store", { cache: "no-store" }).catch(() => null),
      ]);
      setEvents(evList);
      setBookings(bkList);
      if (ordRes && ordRes.ok) {
        const ordData = (await ordRes.json()) as { invitations?: StoredInvitationOrder[] };
        setInvitations(ordData.invitations ?? []);
      }
      await refreshBadge().catch(() => {});
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load payments from backend.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleConfirm(booking: AdminBooking) {
    const pendingPayment = booking.payments.find(
      (p) => p.status === "MANUAL_REVIEW" || p.status === "PENDING",
    );
    if (!pendingPayment) {
      setToast({ msg: "No pending payment found to verify for this booking.", type: "error" });
      return;
    }

    setBusyId(booking.id);
    setLastWhatsappUrl("");
    try {
      await reconcilePayment(pendingPayment.id);
      const waUrl = buildBookingWhatsAppUrl(booking);
      setLastWhatsappUrl(waUrl);
      const codes = booking.tickets.map((t) => t.code).join(", ");
      setToast({
        msg: `Confirmed ${booking.reference}${codes ? ` (${codes})` : ""} in PostgreSQL & ledger. WhatsApp link ready.`,
        type: "success",
      });
      window.open(waUrl, "_blank", "noopener,noreferrer");
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to confirm payment.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleReject(booking: AdminBooking) {
    setBusyId(booking.id);
    try {
      await cancelAdminBooking(booking.id);
      setToast({
        msg: `Booking ${booking.reference} cancelled and remaining tickets restored atomically.`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to cancel booking.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleRefund(booking: AdminBooking) {
    const captured = booking.payments.find((p) => p.status === "CAPTURED");
    if (!captured) return;
    setBusyId(booking.id);
    try {
      await refundPayment(captured.id);
      setToast({
        msg: `Refunded ${booking.reference}: reversing ledger posted & tickets restored.`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to refund payment.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleConfirmInvitation(inv: StoredInvitationOrder) {
    setBusyId(inv.id);
    setLastWhatsappUrl("");
    try {
      const res = await fetch("/api/orders/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "confirm_invitation", invitationId: inv.id }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        whatsappUrl?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok) throw new Error(payload.error || "Confirmation failed");
      if (payload.whatsappUrl) {
        setLastWhatsappUrl(payload.whatsappUrl);
        window.open(payload.whatsappUrl, "_blank", "noopener,noreferrer");
      }
      setToast({
        msg: `Invitation ${inv.id} (${inv.coupleTitle}) confirmed & unlocked! Email & WhatsApp triggered.`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to confirm invitation.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleRejectInvitation(inv: StoredInvitationOrder) {
    setBusyId(inv.id);
    try {
      const res = await fetch("/api/orders/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "reject_invitation", invitationId: inv.id }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) throw new Error(payload.error || "Rejection failed");
      setToast({ msg: `Invitation payment ${inv.id} rejected.`, type: "success" });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to reject invitation.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  const baseFiltered = bookings.filter((b) => {
    if (eventFilter !== "ALL" && b.eventId !== eventFilter) return false;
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

  const pendingTransfer = baseFiltered.filter(
    (b) =>
      b.status === "PENDING_MANUAL_REVIEW" &&
      (b.payments[0]?.method ?? "BANK_TRANSFER") === "BANK_TRANSFER",
  );
  const pendingCard = baseFiltered.filter(
    (b) =>
      b.status === "PENDING_PAYMENT" &&
      (b.payments[0]?.method ?? "CARD_GATEWAY") === "CARD_GATEWAY",
  );
  const confirmedList = baseFiltered.filter((b) => b.status === "CONFIRMED");
  const cancelledList = baseFiltered.filter(
    (b) => b.status === "CANCELLED" || b.status === "REFUNDED",
  );

  const pendingTransferSum = pendingTransfer.reduce((s, b) => s + b.totalMinor, 0);
  const pendingCardSum = pendingCard.reduce((s, b) => s + b.totalMinor, 0);
  const confirmedSum = confirmedList.reduce((s, b) => s + b.totalMinor, 0);

  function renderBookingCard(b: AdminBooking) {
    const primaryPayment = b.payments[0];
    const isCard = (primaryPayment?.method ?? "CARD_GATEWAY") === "CARD_GATEWAY";
    const isPending = b.status === "PENDING_MANUAL_REVIEW" || b.status === "PENDING_PAYMENT";
    const busy = busyId === b.id;
    const waUrl = b.status === "CONFIRMED" ? buildBookingWhatsAppUrl(b) : "";
    const lines = summarizeBookingLines(b);
    const receiptUrl = primaryPayment?.receiptUrl ?? null;

    return (
      <div
        key={b.id}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-slate-900">{b.reference}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isCard ? "bg-sky-100 text-sky-800" : "bg-amber-100 text-amber-800"
                }`}
              >
                {isCard ? "Card Payment" : "Bank Transfer"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  b.status === "CONFIRMED"
                    ? "bg-emerald-100 text-emerald-800"
                    : b.status === "CANCELLED" || b.status === "REFUNDED"
                      ? "bg-red-100 text-red-700"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {b.status === "PENDING_PAYMENT"
                  ? "Card Pending · Verify"
                  : b.status === "PENDING_MANUAL_REVIEW"
                    ? "Waiting Bank Receipt Check"
                    : b.status}
              </span>
              <span className="text-xs text-slate-400">{formatDate(b.createdAt)}</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-800">{b.event.title}</p>
            <p className="text-xs text-slate-600">
              <strong>{b.buyerName}</strong> · {b.buyerWhatsapp} · {b.buyerEmail}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-slate-900">{formatLkr(b.totalMinor)}</p>
            <p className="text-xs text-slate-500">{b.tickets.length} ticket(s)</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {lines.map((l) => (
            <span
              key={l.tierId}
              className="rounded bg-slate-100 px-2.5 py-1 font-medium text-slate-700"
            >
              {l.tierName} × {l.qty} ({formatLkr(l.lineTotalMinor)})
            </span>
          ))}
        </div>

        {receiptUrl && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs">
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-amber-900">Uploaded Bank Receipt: </span>
              <a
                href={receiptUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all text-sky-700 underline"
              >
                {receiptUrl}
              </a>
            </div>
            <a
              href={receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded bg-amber-700 px-2.5 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Inspect Slip ↗
            </a>
          </div>
        )}

        {b.status === "CONFIRMED" && b.tickets.length > 0 && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <span className="font-semibold">Unique Ticket Code(s): </span>
            <span className="font-mono font-bold">
              {b.tickets.map((t) => t.code).join(", ")}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {isPending && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm(b)}
                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy ? "Confirming..." : "Confirm Payment & Open WhatsApp"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReject(b)}
                className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Cancel &amp; Restore Tickets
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
              Open WhatsApp Message ↗
            </a>
          )}
          {b.status === "CONFIRMED" &&
            b.payments.some((p) => p.status === "CAPTURED") &&
            !b.tickets.some((t) => t.status === "CHECKED_IN") && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRefund(b)}
                className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {busy ? "Refunding..." : "Refund & Reverse Ledger"}
              </button>
            )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Payment Verification &amp; Reconciliation
          </h1>
          <p className="text-sm text-slate-500">
            Reconcile PostgreSQL payments separated by <strong>Bank Transfer</strong> (receipt check) and{" "}
            <strong>Card Payment</strong> before activating signed QR tickets &amp; ledger entries.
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

      {lastWhatsappUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>WhatsApp confirmation link ready for the confirmed buyer:</span>
          <a
            href={lastWhatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Open WhatsApp Now ↗
          </a>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending Bank Transfers"
          value={String(pendingTransfer.length)}
          hint={`${formatLkr(pendingTransferSum)} awaiting slip check`}
          accent={pendingTransfer.length > 0}
        />
        <StatCard
          label="Pending Card Payments"
          value={String(pendingCard.length)}
          hint={`${formatLkr(pendingCardSum)} awaiting capture`}
          accent={pendingCard.length > 0}
        />
        <StatCard
          label="Confirmed Revenue"
          value={formatLkr(confirmedSum)}
          hint={`${confirmedList.length} confirmed booking(s)`}
          accent
        />
        <StatCard
          label="Cancelled / Refunded"
          value={String(cancelledList.length)}
          hint="Tickets restored atomically"
        />
      </div>

      {/* Filters & Split Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["PENDING_SPLIT", `Pending Split (${pendingTransfer.length + pendingCard.length})`],
              ["PENDING_TRANSFER", `Bank Transfers (${pendingTransfer.length})`],
              ["PENDING_CARD", `Card Payments (${pendingCard.length})`],
              ["CONFIRMED", `Confirmed (${confirmedList.length})`],
              ["CANCELLED", `Cancelled (${cancelledList.length})`],
              ["ALL", `All (${baseFiltered.length})`],
            ] as Array<[PaymentTab, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === key
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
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
            placeholder="Search ref, buyer, phone..."
            className="w-56 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading payments...
        </div>
      ) : tab === "PENDING_SPLIT" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/30 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Bank Transfers Pending Verification
                </h2>
                <p className="text-xs text-slate-600">
                  Inspect uploaded bank slip URL, then confirm or cancel.
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                {pendingTransfer.length}
              </span>
            </div>
            {pendingTransfer.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-200 bg-white p-6 text-center text-xs text-slate-500">
                No pending bank transfer receipts to verify.
              </div>
            ) : (
              <div className="space-y-3">{pendingTransfer.map(renderBookingCard)}</div>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/30 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Card Payments Pending Verification
                </h2>
                <p className="text-xs text-slate-600">
                  Pending card checkouts; confirm to activate QR tickets &amp; ledger entries.
                </p>
              </div>
              <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">
                {pendingCard.length}
              </span>
            </div>
            {pendingCard.length === 0 ? (
              <div className="rounded-xl border border-dashed border-sky-200 bg-white p-6 text-center text-xs text-slate-500">
                No pending card payments to verify.
              </div>
            ) : (
              <div className="space-y-3">{pendingCard.map(renderBookingCard)}</div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-3">
          {(tab === "PENDING_TRANSFER"
            ? pendingTransfer
            : tab === "PENDING_CARD"
              ? pendingCard
              : tab === "CONFIRMED"
                ? confirmedList
                : tab === "CANCELLED"
                  ? cancelledList
                  : baseFiltered
          ).map(renderBookingCard)}
        </div>
      )}

      {/* Pending E-Invitation Template Fee Verifications */}
      {invitations.filter((i) => i.paymentStatus === "WAITING_CONFIRMATION").length > 0 && (
        <section className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Pending E-Invitation Template Fee Transfers
              </h2>
              <p className="text-xs text-slate-600">
                Verify bank receipt to unlock the customer&apos;s unique invitation link &amp; unlimited WhatsApp sharing.
              </p>
            </div>
            <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
              {invitations.filter((i) => i.paymentStatus === "WAITING_CONFIRMATION").length}
            </span>
          </div>
          <div className="space-y-3">
            {invitations
              .filter((i) => i.paymentStatus === "WAITING_CONFIRMATION")
              .map((inv) => (
                <div
                  key={inv.id}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">{inv.id}</span>
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Invitation Bank Transfer
                      </span>
                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {inv.coupleTitle} — {inv.templateLabel}
                      </p>
                      <p className="text-slate-600">
                        Buyer: <strong>{inv.buyerName}</strong> · {inv.buyerPhone} · {inv.buyerEmail}
                      </p>
                    </div>
                    <p className="text-base font-bold text-slate-900">
                      {formatLkr(inv.feeMinor ?? 450000)}
                    </p>
                  </div>
                  {inv.receiptUrl && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2">
                      <span className="font-semibold text-amber-900">Bank Receipt: </span>
                      <a
                        href={inv.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-sky-700 underline"
                      >
                        {inv.receiptUrl}
                      </a>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === inv.id}
                      onClick={() => void handleConfirmInvitation(inv)}
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {busyId === inv.id ? "Confirming..." : "Confirm & Open WhatsApp"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === inv.id}
                      onClick={() => void handleRejectInvitation(inv)}
                      className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading payments...</div>}>
      <PaymentsContent />
    </Suspense>
  );
}
