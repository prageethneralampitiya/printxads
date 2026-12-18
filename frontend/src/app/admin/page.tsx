"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EventItem } from "@/data/events";
import type { EventBooking } from "@/lib/events-r2";
import type { StoredInvitationOrder, StoredPrintOrder } from "@/lib/orders-r2";
import { loadAllLocalOrders } from "@/lib/cart";
import { formatDate, formatLkr } from "@/lib/format";
import { loadHomeConfig, saveHomeConfig, useHomeConfig } from "@/lib/home-config";
import { StatCard } from "./AdminUi";

export default function AdminDashboardPage() {
  const { shop } = useHomeConfig();
  const [logoSavedMsg, setLogoSavedMsg] = useState("");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<EventBooking[]>([]);
  const [printOrders, setPrintOrders] = useState<StoredPrintOrder[]>([]);
  const [invitations, setInvitations] = useState<StoredInvitationOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const [evRes, ordRes] = await Promise.all([
        fetch("/api/events/store?bookings=1", { cache: "no-store" }),
        fetch("/api/orders/store", { cache: "no-store" }),
      ]);
      if (!evRes.ok) throw new Error("Failed to load overall dashboard details.");
      const evData = (await evRes.json()) as { events: EventItem[]; bookings: EventBooking[] };
      setEvents(evData.events ?? []);
      setBookings(evData.bookings ?? []);

      const ordData = ordRes.ok
        ? ((await ordRes.json()) as {
            printOrders?: StoredPrintOrder[];
            invitations?: StoredInvitationOrder[];
          })
        : { printOrders: [], invitations: [] };

      // Merge R2 print orders with any local browser orders (deduplicated by reference)
      const r2Prints = ordData.printOrders ?? [];
      const localPrints = loadAllLocalOrders();
      const mergedMap = new Map<string, StoredPrintOrder>();
      for (const p of r2Prints) mergedMap.set(p.reference, p);
      for (const lp of localPrints) {
        if (!mergedMap.has(lp.reference)) {
          mergedMap.set(lp.reference, {
            reference: lp.reference,
            email: lp.email,
            productName: lp.productName,
            quantity: lp.quantity,
            totalMinor: lp.totalMinor,
            status: lp.status,
            paymentMethod: lp.paymentMethod,
            deliveryMethod: lp.deliveryMethod,
            createdAt: lp.createdAt,
          });
        }
      }
      setPrintOrders(Array.from(mergedMap.values()));
      setInvitations(ordData.invitations ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  function handleQuickLogoUpload(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const current = loadHomeConfig();
      saveHomeConfig({
        ...current,
        shop: { ...current.shop, logoUrl: reader.result },
      });
      setLogoSavedMsg("Logo updated across the site!");
      setTimeout(() => setLogoSavedMsg(""), 3000);
    };
    reader.readAsDataURL(file);
  }

  function handleResetLogo() {
    const current = loadHomeConfig();
    saveHomeConfig({
      ...current,
      shop: { ...current.shop, logoUrl: "" },
    });
    setLogoSavedMsg("Logo reset to default.");
    setTimeout(() => setLogoSavedMsg(""), 3000);
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Loading live dashboard metrics…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const now = new Date();
  const upcomingEvents = events.filter((e) => new Date(e.date) > now);
  const totalRemaining = events.reduce(
    (sum, e) => sum + e.tiers.reduce((s, t) => s + t.available, 0),
    0,
  );

  const activeBookings = bookings.filter((b) => b.status !== "REJECTED");
  const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
  const pendingTransfers = bookings.filter(
    (b) => b.status === "WAITING_CONFIRMATION" && b.paymentMethod === "BANK_TRANSFER",
  );
  const pendingCards = bookings.filter(
    (b) => b.status === "PAYMENT_RECEIVED_PENDING_CONFIRM" && b.paymentMethod === "CARD_SANDBOX",
  );
  const totalPendingCount = pendingTransfers.length + pendingCards.length;

  const soldTickets = activeBookings.reduce(
    (sum, b) => sum + b.lines.reduce((s, l) => s + l.qty, 0),
    0,
  );
  const issuedTicketIds = confirmedBookings.reduce((sum, b) => sum + b.ticketIds.length, 0);

  const confirmedRevenueMinor = confirmedBookings.reduce((sum, b) => sum + b.totalMinor, 0);
  const pendingRevenueMinor = [...pendingTransfers, ...pendingCards].reduce(
    (sum, b) => sum + b.totalMinor,
    0,
  );
  const ticketGrossMinor = confirmedRevenueMinor + pendingRevenueMinor;
  const cardRevenueMinor = activeBookings
    .filter((b) => b.paymentMethod === "CARD_SANDBOX")
    .reduce((sum, b) => sum + b.totalMinor, 0);
  const bankRevenueMinor = activeBookings
    .filter((b) => b.paymentMethod === "BANK_TRANSFER")
    .reduce((sum, b) => sum + b.totalMinor, 0);

  // Print Product Sold metrics
  const totalPrintRevenueMinor = printOrders.reduce((s, p) => s + (p.totalMinor || 0), 0);
  const totalPrintUnits = printOrders.reduce((s, p) => s + (p.quantity || 0), 0);

  // Invitation metrics
  const totalInvitationGuests = invitations.reduce((s, i) => s + (i.guestCount || 0), 0);
  const totalInvitationAccepted = invitations.reduce((s, i) => s + (i.acceptedCount || 0), 0);

  const recentBookings = bookings.slice(0, 5);
  const recentPrints = printOrders.slice(0, 5);
  const recentInvitations = invitations.slice(0, 5);

  return (
    <div className="max-w-7xl space-y-8">
      {/* Quick Brand Logo Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 min-w-16 items-center justify-center rounded-lg border border-slate-200 bg-[#161618] px-3">
            {shop.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={shop.logoUrl}
                alt={shop.brandName}
                className="h-8 max-w-[120px] object-contain"
              />
            ) : (
              <span className="font-display text-sm tracking-widest text-white">
                {shop.brandName}
              </span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Site Brand Logo</p>
            <p className="text-xs text-slate-500">
              {logoSavedMsg || "Appears in the top navigation bar across all pages."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
            Upload Logo
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleQuickLogoUpload(e.target.files?.[0])}
              className="hidden"
            />
          </label>
          {shop.logoUrl && (
            <button
              type="button"
              onClick={handleResetLogo}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Refresh Metrics
          </button>
        </div>
      </section>

      {/* Overall Platform KPI Summary (Tickets + Print Products + Invitations) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Platform Revenue"
          value={formatLkr(ticketGrossMinor + totalPrintRevenueMinor)}
          hint={`Tickets ${formatLkr(ticketGrossMinor)} · Print ${formatLkr(totalPrintRevenueMinor)}`}
          accent
        />
        <StatCard
          label="Event Tickets Sold"
          value={`${soldTickets} sold`}
          hint={`${totalRemaining} remaining · ${issuedTicketIds} confirmed IDs`}
        />
        <StatCard
          label="Print Products Sold"
          value={`${printOrders.length} orders`}
          hint={`${totalPrintUnits.toLocaleString()} units · ${formatLkr(totalPrintRevenueMinor)}`}
        />
        <StatCard
          label="E-Invitations Created"
          value={`${invitations.length} invites`}
          hint={`${totalInvitationGuests} guests · ${totalInvitationAccepted} RSVPs accepted`}
          accent={totalPendingCount > 0}
        />
      </section>

      {/* Payment Verification Queue + Events Summary */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Payment Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Payment Verification &amp; Methods
              </h2>
              <p className="text-xs text-slate-500">
                {totalPendingCount} pending verification ({pendingTransfers.length} Bank Transfers ·{" "}
                {pendingCards.length} Card Payments)
              </p>
            </div>
            <Link
              href="/admin/payments"
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Verify Payments →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <p className="font-semibold text-amber-900">Pending Bank Transfers</p>
              <p className="mt-1 text-xl font-bold text-amber-950">{pendingTransfers.length}</p>
              <p className="mt-0.5 text-amber-800">
                {formatLkr(pendingTransfers.reduce((s, b) => s + b.totalMinor, 0))} awaiting slip check
              </p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
              <p className="font-semibold text-sky-900">Pending Card Payments</p>
              <p className="mt-1 text-xl font-bold text-sky-950">{pendingCards.length}</p>
              <p className="mt-0.5 text-sky-800">
                {formatLkr(pendingCards.reduce((s, b) => s + b.totalMinor, 0))} received · verify
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
            <div>
              <span className="text-slate-500">Total Card Ticket Sales</span>
              <p className="text-sm font-bold text-slate-900">{formatLkr(cardRevenueMinor)}</p>
            </div>
            <div>
              <span className="text-slate-500">Total Bank Transfer Ticket Sales</span>
              <p className="text-sm font-bold text-slate-900">{formatLkr(bankRevenueMinor)}</p>
            </div>
          </div>
        </div>

        {/* Events Overview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Events Overview</h2>
              <p className="text-xs text-slate-500">
                {events.length} active event(s) · {upcomingEvents.length} upcoming
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/admin/reports"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reports
              </Link>
              <Link
                href="/admin/events"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Manage Events
              </Link>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {events.slice(0, 4).map((ev) => {
              const evRemaining = ev.tiers.reduce((s, t) => s + t.available, 0);
              const evSold = activeBookings
                .filter((b) => b.eventSlug === ev.slug)
                .reduce((s, b) => s + b.lines.reduce((x, l) => x + l.qty, 0), 0);

              return (
                <div key={ev.slug} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ev.imageUrl || "/images/event-live.jpg"}
                      alt={ev.title}
                      className="h-10 w-14 shrink-0 rounded-md border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{ev.title}</p>
                      <p className="truncate text-slate-500">
                        {formatDate(ev.date)} · {ev.city}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-emerald-700">{evRemaining} left</p>
                    <p className="text-slate-500">{evSold} sold</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Print Products Sold + E-Invitations Data */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Print Products Sold */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Print Products Sold
              </h2>
              <p className="text-xs text-slate-500">
                {printOrders.length} order(s) · {totalPrintUnits.toLocaleString()} total units ·{" "}
                {formatLkr(totalPrintRevenueMinor)}
              </p>
            </div>
            <Link
              href="/print"
              target="_blank"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Print Catalog ↗
            </Link>
          </div>

          {recentPrints.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No print product orders recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Ref</th>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentPrints.map((p) => (
                    <tr key={p.reference} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-mono font-bold text-slate-900">
                        {p.reference}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium text-slate-800">{p.productName}</p>
                        <p className="text-slate-500">{p.email}</p>
                      </td>
                      <td className="px-3 py-2 font-semibold">{p.quantity}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-slate-900">
                        {formatLkr(p.totalMinor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* E-Invitations Data */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Digital E-Invitations
              </h2>
              <p className="text-xs text-slate-500">
                {invitations.length} invitation(s) published · {totalInvitationGuests} guest(s) ·{" "}
                {totalInvitationAccepted} RSVP accepted
              </p>
            </div>
            <Link
              href="/invitations/studio"
              target="_blank"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Open Studio ↗
            </Link>
          </div>

          {recentInvitations.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No published E-Invitation orders recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Couple / Hosts</th>
                    <th className="px-3 py-2">Template</th>
                    <th className="px-3 py-2">Guests</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentInvitations.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2">
                        <p className="font-semibold text-slate-900">{inv.coupleTitle}</p>
                        <p className="text-slate-500">
                          {inv.eventDate} · {inv.venue}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-slate-700">{inv.templateLabel}</td>
                      <td className="px-3 py-2">
                        <span className="font-semibold text-slate-900">{inv.guestCount}</span>{" "}
                        <span className="text-emerald-700">({inv.acceptedCount} RSVP)</span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Recent Ticket Bookings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">Recent Ticket Bookings</h2>
          <Link
            href="/admin/bookings"
            className="text-xs font-semibold text-slate-700 hover:underline"
          >
            View all bookings →
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">No bookings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Ref</th>
                  <th className="px-3 py-2.5">Buyer</th>
                  <th className="px-3 py-2.5">Event</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono font-bold text-slate-900">{b.id}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-slate-800">{b.buyerName}</p>
                      <p className="text-slate-500">{b.buyerPhone}</p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">{b.eventTitle}</td>
                    <td className="px-3 py-2.5">
                      {b.paymentMethod === "CARD_SANDBOX" ? "Card Payment" : "Bank Transfer"}
                    </td>
                    <td className="px-3 py-2.5">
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
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                      {formatLkr(b.totalMinor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
