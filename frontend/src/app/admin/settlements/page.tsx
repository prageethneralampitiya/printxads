"use client";

import { useEffect, useState } from "react";
import {
  approveSettlement,
  calculateSettlement,
  fetchAdminEvents,
  fetchSettlements,
  markSettlementPaid,
  type AdminEvent,
  type Settlement,
} from "@/lib/admin-api";
import { formatDate, formatLkr } from "@/lib/format";
import { StatCard, ToastBanner } from "../AdminUi";

function statusBadgeClass(status: string): string {
  if (status === "PAID") return "bg-emerald-100 text-emerald-800";
  if (status === "APPROVED") return "bg-sky-100 text-sky-800";
  return "bg-amber-100 text-amber-800";
}

export default function AdminSettlementsPage() {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  async function load() {
    setLoading(true);
    try {
      const [stList, evList] = await Promise.all([
        fetchSettlements(),
        fetchAdminEvents(),
      ]);
      setSettlements(stList);
      setEvents(evList);
      if (evList[0] && !selectedEventId) {
        setSelectedEventId(evList[0].id);
      }
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load organizer settlements.",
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

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const ev = events.find((x) => x.id === selectedEventId);
    if (!ev) return;

    setBusyId("calc");
    try {
      const draft = await calculateSettlement({
        eventId: ev.id,
        organizerId: ev.organizerId,
      });
      setToast({
        msg: `Draft settlement calculated from immutable ledger for "${ev.title}" (Net Payable: ${formatLkr(draft.netPayableMinor)}).`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Could not calculate settlement.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleApprove(s: Settlement) {
    setBusyId(s.id);
    try {
      await approveSettlement(s.id);
      setToast({
        msg: `Settlement for "${s.event.title}" approved for payout.`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Approval failed.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleMarkPaid(s: Settlement) {
    setBusyId(s.id);
    try {
      await markSettlementPaid(s.id);
      setToast({
        msg: `Settlement for "${s.event.title}" (${s.organizer.name}) marked PAID.`,
        type: "success",
      });
      await load();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to mark settlement paid.",
        type: "error",
      });
    } finally {
      setBusyId("");
    }
  }

  const draftSum = settlements
    .filter((s) => s.status === "DRAFT")
    .reduce((sum, s) => sum + s.netPayableMinor, 0);
  const approvedSum = settlements
    .filter((s) => s.status === "APPROVED")
    .reduce((sum, s) => sum + s.netPayableMinor, 0);
  const paidSum = settlements
    .filter((s) => s.status === "PAID")
    .reduce((sum, s) => sum + s.netPayableMinor, 0);
  const commissionSum = settlements.reduce((sum, s) => sum + s.commissionMinor, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Organizer Settlements &amp; Payouts
          </h1>
          <p className="text-sm text-slate-500">
            Derive net organizer payouts from immutable double-entry ledger journals (`DRAFT → APPROVED → PAID`).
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Draft Net Payable"
          value={formatLkr(draftSum)}
          hint="Awaiting finance approval"
          accent={draftSum > 0}
        />
        <StatCard
          label="Approved · Ready to Wire"
          value={formatLkr(approvedSum)}
          hint="Approved by finance"
          accent={approvedSum > 0}
        />
        <StatCard
          label="Total Paid Out"
          value={formatLkr(paidSum)}
          hint="Completed bank transfers"
          accent
        />
        <StatCard
          label="Platform Commission"
          value={formatLkr(commissionSum)}
          hint="Across calculated settlements"
        />
      </div>

      <form
        onSubmit={(e) => void handleCalculate(e)}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="min-w-[260px] flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Select Event to Calculate Ledger Settlement
          </label>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.organizer.name})
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={busyId === "calc" || events.length === 0}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {busyId === "calc" ? "Calculating..." : "Calculate Draft Settlement"}
        </button>
      </form>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading settlements...
        </div>
      ) : settlements.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No settlements calculated yet. Select an event with confirmed bookings above to generate a draft settlement.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Event &amp; Organizer</th>
                <th className="px-4 py-3 text-right">Gross Captured</th>
                <th className="px-4 py-3 text-right">Refunds</th>
                <th className="px-4 py-3 text-right">Commission</th>
                <th className="px-4 py-3 text-right">Net Payable</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Finance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {settlements.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{s.event.title}</p>
                    <p className="text-slate-500">
                      {s.organizer.name} · {formatDate(s.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-800">
                    {formatLkr(s.grossMinor)}
                  </td>
                  <td className="px-4 py-3 text-right text-red-600">
                    {formatLkr(s.refundsMinor ?? 0)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {formatLkr(s.commissionMinor)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    {formatLkr(s.netPayableMinor)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(s.status)}`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.status === "DRAFT" && (
                      <button
                        type="button"
                        disabled={busyId === s.id}
                        onClick={() => void handleApprove(s)}
                        className="rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                      >
                        {busyId === s.id ? "Approving..." : "Approve Payout"}
                      </button>
                    )}
                    {s.status === "APPROVED" && (
                      <button
                        type="button"
                        disabled={busyId === s.id}
                        onClick={() => void handleMarkPaid(s)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {busyId === s.id ? "Updating..." : "Mark Wire Paid"}
                      </button>
                    )}
                    {s.status === "PAID" && (
                      <span className="text-slate-400">
                        Paid{s.paidAt ? ` ${formatDate(s.paidAt)}` : ""}
                      </span>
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
