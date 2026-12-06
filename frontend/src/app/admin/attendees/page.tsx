"use client";

import { useEffect, useState } from "react";
import type { EventItem } from "@/data/events";
import type { EventBooking } from "@/lib/events-r2";
import { formatDate } from "@/lib/format";
import { ToastBanner } from "../AdminUi";

interface AttendeeRow {
  ticketId: string;
  bookingId: string;
  eventSlug: string;
  eventTitle: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  checkedInAt?: string;
}

export default function AdminAttendeesPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<EventBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busyTicket, setBusyTicket] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/events/store?bookings=1", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load attendees.");
      const data = (await res.json()) as { events: EventItem[]; bookings: EventBooking[] };
      setEvents(data.events ?? []);
      setBookings(data.bookings ?? []);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load attendees.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCheckIn(row: AttendeeRow) {
    setBusyTicket(row.ticketId);
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check_in_ticket",
          bookingId: row.bookingId,
          ticketId: row.ticketId,
        }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Check-in failed");
      }
      setToast({ msg: `Ticket ${row.ticketId} checked in!`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Check-in failed", type: "error" });
    } finally {
      setBusyTicket("");
    }
  }

  const rows: AttendeeRow[] = [];
  for (const b of bookings) {
    if (b.status !== "CONFIRMED") continue;
    for (const ticketId of b.ticketIds) {
      rows.push({
        ticketId,
        bookingId: b.id,
        eventSlug: b.eventSlug,
        eventTitle: b.eventTitle,
        buyerName: b.buyerName,
        buyerEmail: b.buyerEmail,
        buyerPhone: b.buyerPhone,
        checkedInAt: b.checkedInTickets?.[ticketId],
      });
    }
  }

  const filtered = rows.filter((r) => {
    if (eventFilter && r.eventSlug !== eventFilter) return false;
    if (statusFilter === "CHECKED_IN" && !r.checkedInAt) return false;
    if (statusFilter === "NOT_CHECKED_IN" && r.checkedInAt) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        r.ticketId.toLowerCase().includes(q) ||
        r.buyerName.toLowerCase().includes(q) ||
        r.buyerPhone.toLowerCase().includes(q) ||
        r.buyerEmail.toLowerCase().includes(q) ||
        r.bookingId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Confirmed Attendees &amp; Gate Check-In
          </h1>
          <p className="text-sm text-slate-500">
            Verify unique Ticket IDs issued to confirmed buyers and mark gate check-in.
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
          placeholder="Search Unique Ticket ID, name, phone..."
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Check-In States</option>
          <option value="NOT_CHECKED_IN">Pending Entry</option>
          <option value="CHECKED_IN">Checked In</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading attendees...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No confirmed tickets found. Confirm a pending payment first to generate Unique Ticket IDs.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Unique Ticket ID</th>
                <th className="px-4 py-3">Attendee</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Gate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.ticketId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-emerald-700">{r.ticketId}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{r.buyerName}</p>
                    <p className="text-slate-500">
                      {r.buyerPhone} · Ref {r.bookingId}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{r.eventTitle}</td>
                  <td className="px-4 py-3">
                    {r.checkedInAt ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Checked in · {formatDate(r.checkedInAt)}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        Valid · Ready for entry
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {!r.checkedInAt && (
                      <button
                        type="button"
                        disabled={busyTicket === r.ticketId}
                        onClick={() => void handleCheckIn(r)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        {busyTicket === r.ticketId ? "Checking..." : "Check In"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
