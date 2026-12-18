"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EventItem } from "@/data/events";
import type { EventBooking } from "@/lib/events-r2";
import { formatDate, formatLkr } from "@/lib/format";
import { StatCard, ToastBanner } from "../AdminUi";

interface TierReportRow {
  tierId: string;
  tierName: string;
  priceMinor: number;
  remaining: number;
  confirmedSold: number;
  pendingSold: number;
  revenueMinor: number;
}

interface EventReportRow {
  event: EventItem;
  totalRemaining: number;
  confirmedTickets: number;
  pendingTickets: number;
  rejectedTickets: number;
  confirmedRevenueMinor: number;
  pendingRevenueMinor: number;
  cardRevenueMinor: number;
  bankTransferRevenueMinor: number;
  tierRows: TierReportRow[];
  bookingCount: number;
}

export default function AdminReportsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<EventBooking[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/events/store?bookings=1", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load event report data.");
      const data = (await res.json()) as { events: EventItem[]; bookings: EventBooking[] };
      setEvents(data.events ?? []);
      setBookings(data.bookings ?? []);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load reports.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const eventReports: EventReportRow[] = events.map((ev) => {
    const evBookings = bookings.filter((b) => b.eventSlug === ev.slug);
    let confirmedTickets = 0;
    let pendingTickets = 0;
    let rejectedTickets = 0;
    let confirmedRevenueMinor = 0;
    let pendingRevenueMinor = 0;
    let cardRevenueMinor = 0;
    let bankTransferRevenueMinor = 0;

    const tierMap = new Map<string, TierReportRow>();
    for (const t of ev.tiers) {
      tierMap.set(t.id, {
        tierId: t.id,
        tierName: t.name,
        priceMinor: t.priceMinor,
        remaining: t.available,
        confirmedSold: 0,
        pendingSold: 0,
        revenueMinor: 0,
      });
    }

    for (const b of evBookings) {
      const qtySum = b.lines.reduce((s, l) => s + l.qty, 0);
      if (b.status === "REJECTED") {
        rejectedTickets += qtySum;
        continue;
      }

      const isConfirmed = b.status === "CONFIRMED";
      if (isConfirmed) {
        confirmedTickets += qtySum;
        confirmedRevenueMinor += b.totalMinor;
      } else {
        pendingTickets += qtySum;
        pendingRevenueMinor += b.totalMinor;
      }

      if (b.paymentMethod === "CARD_SANDBOX") {
        cardRevenueMinor += b.totalMinor;
      } else {
        bankTransferRevenueMinor += b.totalMinor;
      }

      for (const l of b.lines) {
        const row = tierMap.get(l.tierId);
        if (row) {
          if (isConfirmed) row.confirmedSold += l.qty;
          else row.pendingSold += l.qty;
          row.revenueMinor += l.lineTotalMinor;
        }
      }
    }

    return {
      event: ev,
      totalRemaining: ev.tiers.reduce((s, t) => s + t.available, 0),
      confirmedTickets,
      pendingTickets,
      rejectedTickets,
      confirmedRevenueMinor,
      pendingRevenueMinor,
      cardRevenueMinor,
      bankTransferRevenueMinor,
      tierRows: Array.from(tierMap.values()),
      bookingCount: evBookings.length,
    };
  });

  const visibleReports =
    selectedSlug === "ALL"
      ? eventReports
      : eventReports.filter((r) => r.event.slug === selectedSlug);

  const totalConfirmedRev = visibleReports.reduce((s, r) => s + r.confirmedRevenueMinor, 0);
  const totalPendingRev = visibleReports.reduce((s, r) => s + r.pendingRevenueMinor, 0);
  const totalSoldTickets = visibleReports.reduce(
    (s, r) => s + r.confirmedTickets + r.pendingTickets,
    0,
  );
  const totalRemainingTickets = visibleReports.reduce((s, r) => s + r.totalRemaining, 0);
  const totalCardRev = visibleReports.reduce((s, r) => s + r.cardRevenueMinor, 0);
  const totalBankRev = visibleReports.reduce((s, r) => s + r.bankTransferRevenueMinor, 0);

  function exportCsv() {
    const header = [
      "Event Title",
      "Event Slug",
      "Tier Name",
      "Price (LKR)",
      "Confirmed Sold",
      "Pending Verify",
      "Remaining",
      "Total Sold",
      "Tier Revenue (LKR)",
    ];
    const rows: string[][] = [header];
    for (const r of visibleReports) {
      for (const t of r.tierRows) {
        rows.push([
          `"${r.event.title.replace(/"/g, '""')}"`,
          r.event.slug,
          `"${t.tierName.replace(/"/g, '""')}"`,
          (t.priceMinor / 100).toFixed(2),
          String(t.confirmedSold),
          String(t.pendingSold),
          String(t.remaining),
          String(t.confirmedSold + t.pendingSold),
          (t.revenueMinor / 100).toFixed(2),
        ]);
      }
    }
    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `event-sales-report-${selectedSlug === "ALL" ? "all" : selectedSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Event Sales &amp; Inventory Reports
          </h1>
          <p className="text-sm text-slate-500">
            Check how each event is selling — tier breakdown, remaining tickets, and Card vs Bank Transfer revenue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
          >
            <option value="ALL">All Events ({events.length})</option>
            {events.map((ev) => (
              <option key={ev.slug} value={ev.slug}>
                {ev.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportCsv}
            disabled={visibleReports.length === 0}
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>
      </div>

      <ToastBanner
        message={toast.msg}
        type={toast.type}
        onDismiss={() => setToast({ msg: "", type: "success" })}
      />

      {/* Top KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Gross Sales"
          value={formatLkr(totalConfirmedRev + totalPendingRev)}
          hint={`Confirmed ${formatLkr(totalConfirmedRev)} · Pending ${formatLkr(totalPendingRev)}`}
          accent
        />
        <StatCard
          label="Tickets Sold / Remaining"
          value={`${totalSoldTickets} sold`}
          hint={`${totalRemainingTickets} tickets remaining`}
        />
        <StatCard
          label="Card Payment Sales"
          value={formatLkr(totalCardRev)}
          hint="Sandbox / Card gateway"
        />
        <StatCard
          label="Bank Transfer Sales"
          value={formatLkr(totalBankRev)}
          hint="With uploaded bank receipts"
        />
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading event reports...
        </div>
      ) : visibleReports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No events found.
        </div>
      ) : (
        <div className="space-y-5">
          {visibleReports.map((r) => {
            const totalCapacity = r.confirmedTickets + r.pendingTickets + r.totalRemaining;
            const sellThrough =
              totalCapacity > 0
                ? Math.round(((r.confirmedTickets + r.pendingTickets) / totalCapacity) * 100)
                : 0;

            return (
              <section
                key={r.event.slug}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        {r.event.title}
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {sellThrough}% sold
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(r.event.date)} · {r.event.venue}, {r.event.city} ·{" "}
                      {r.bookingCount} booking(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/payments`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Verify Payments
                    </Link>
                    <Link
                      href={`/events/${r.event.slug}`}
                      target="_blank"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Public Page ↗
                    </Link>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-600">
                    <span>
                      Sold: <strong>{r.confirmedTickets + r.pendingTickets}</strong> (Confirmed:{" "}
                      {r.confirmedTickets}, Pending Verify: {r.pendingTickets})
                    </span>
                    <span>
                      Remaining: <strong>{r.totalRemaining}</strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${Math.min(100, sellThrough)}%` }}
                    />
                  </div>
                </div>

                {/* Revenue Split Row */}
                <div className="grid gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg bg-emerald-50 p-3">
                    <p className="text-emerald-700 font-medium">Confirmed Revenue</p>
                    <p className="mt-0.5 text-sm font-bold text-emerald-900">
                      {formatLkr(r.confirmedRevenueMinor)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-3">
                    <p className="text-amber-700 font-medium">Pending Verification</p>
                    <p className="mt-0.5 text-sm font-bold text-amber-900">
                      {formatLkr(r.pendingRevenueMinor)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-sky-50 p-3">
                    <p className="text-sky-700 font-medium">Card Payments</p>
                    <p className="mt-0.5 text-sm font-bold text-sky-900">
                      {formatLkr(r.cardRevenueMinor)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-600 font-medium">Bank Transfers</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatLkr(r.bankTransferRevenueMinor)}
                    </p>
                  </div>
                </div>

                {/* Tier Breakdown Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Ticket Tier</th>
                        <th className="px-4 py-2.5">Unit Price</th>
                        <th className="px-4 py-2.5">Confirmed Sold</th>
                        <th className="px-4 py-2.5">Pending Verify</th>
                        <th className="px-4 py-2.5">Remaining</th>
                        <th className="px-4 py-2.5 text-right">Tier Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {r.tierRows.map((t) => (
                        <tr key={t.tierId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-semibold text-slate-800">{t.tierName}</td>
                          <td className="px-4 py-2.5 text-slate-600">{formatLkr(t.priceMinor)}</td>
                          <td className="px-4 py-2.5 font-medium text-emerald-700">
                            {t.confirmedSold}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-amber-700">
                            {t.pendingSold}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            {t.remaining}
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                            {formatLkr(t.revenueMinor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
