"use client";

import { useEffect, useState } from "react";
import {
  checkInAttendee,
  checkInByQrToken,
  fetchAdminAttendees,
  fetchAdminEvents,
  type AdminAttendee,
  type AdminEvent,
} from "@/lib/admin-api";
import { formatDate } from "@/lib/format";
import { ToastBanner } from "../AdminUi";
import { GateCameraScanner } from "./GateCameraScanner";

export default function AdminAttendeesPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [attendees, setAttendees] = useState<AdminAttendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busyTicket, setBusyTicket] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  async function load() {
    setLoading(true);
    try {
      const [evList, attList] = await Promise.all([
        fetchAdminEvents(),
        fetchAdminAttendees(),
      ]);
      setEvents(evList);
      setAttendees(attList);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load attendees from backend.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCheckIn(row: AdminAttendee) {
    setBusyTicket(row.id);
    try {
      const res = await checkInAttendee(row.id);
      setToast({ msg: `Ticket ${res.code} (${res.buyerName}) checked in!`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Check-in failed", type: "error" });
    } finally {
      setBusyTicket("");
    }
  }

  async function submitQrToken(token: string) {
    if (!token.trim()) return;
    setScanning(true);
    try {
      const res = await checkInByQrToken(token.trim());
      setToast({
        msg: `Admitted: ${res.buyerName} (${res.tierName}) — ${res.code}`,
        type: "success",
      });
      setQrInput("");
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "QR check-in failed", type: "error" });
    } finally {
      setScanning(false);
    }
  }

  async function handleQrCheckIn(e: React.FormEvent) {
    e.preventDefault();
    await submitQrToken(qrInput);
  }

  const filtered = attendees.filter((r) => {
    if (eventFilter && r.booking.event.id !== eventFilter) return false;
    if (statusFilter === "CHECKED_IN" && r.status !== "CHECKED_IN") return false;
    if (statusFilter === "NOT_CHECKED_IN" && r.status !== "VALID") return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        r.code.toLowerCase().includes(q) ||
        r.booking.buyerName.toLowerCase().includes(q) ||
        r.booking.buyerWhatsapp.toLowerCase().includes(q) ||
        r.booking.buyerEmail.toLowerCase().includes(q) ||
        r.booking.reference.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Attendees &amp; Gate Check-In
          </h1>
          <p className="text-sm text-slate-500">
            Verify unique Ticket IDs &amp; signed QR tokens from PostgreSQL and mark gate check-in.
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

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
        <form
          onSubmit={(e) => void handleQrCheckIn(e)}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder="Scan or paste signed QR token or Ticket Code (e.g. QR-...)"
            className="min-w-[260px] flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
          />
          <button
            type="submit"
            disabled={scanning || !qrInput.trim()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {scanning ? "Verifying..." : "Scan / Check In"}
          </button>
        </form>

        <GateCameraScanner
          disabled={scanning}
          onDetected={(token) => submitQrToken(token)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Ticket Code, name, phone, booking ref..."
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
          No attendee tickets found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Ticket Code</th>
                <th className="px-4 py-3">Attendee</th>
                <th className="px-4 py-3">Event &amp; Tier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Gate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => {
                const canCheckIn = r.status === "VALID" && r.booking.status === "CONFIRMED";
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">{r.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{r.booking.buyerName}</p>
                      <p className="text-slate-500">
                        {r.booking.buyerWhatsapp} · Ref {r.booking.reference}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p className="font-medium">{r.booking.event.title}</p>
                      <p className="text-slate-400">{r.tier.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      {r.status === "CHECKED_IN" ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Checked in{r.checkedInAt ? ` · ${formatDate(r.checkedInAt)}` : ""}
                        </span>
                      ) : r.status === "CANCELLED" ? (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                          Cancelled
                        </span>
                      ) : r.booking.status !== "CONFIRMED" ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          Booking {r.booking.status}
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Valid · Ready for entry
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canCheckIn && (
                        <button
                          type="button"
                          disabled={busyTicket === r.id}
                          onClick={() => void handleCheckIn(r)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          {busyTicket === r.id ? "Checking..." : "Check In"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
