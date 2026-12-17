"use client";

import { useEffect, useState } from "react";
import {
  addEventTier,
  deleteEventTier,
  fetchAdminEvents,
  updateEventTier,
  type AdminEvent,
  type AdminTier,
} from "@/lib/admin-api";
import { formatLkr } from "@/lib/format";
import { AdminModal, ToastBanner } from "../AdminUi";

function deriveTierCode(name: string, existingCodes: Set<string>): string {
  const base =
    name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 16) || "TIER";
  if (!existingCodes.has(base)) return base;
  let n = 2;
  while (existingCodes.has(`${base}_${n}`)) n += 1;
  return `${base}_${n}`;
}

export default function AdminCategoriesPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [eventFilter, setEventFilter] = useState("");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  // Add Modal
  const [showAdd, setShowAdd] = useState(false);
  const [addEventId, setAddEventId] = useState("");
  const [addCode, setAddCode] = useState("");
  const [addName, setAddName] = useState("");
  const [addPriceLkr, setAddPriceLkr] = useState("");
  const [addCapacity, setAddCapacity] = useState("");
  const [addMax, setAddMax] = useState("6");

  // Edit Modal
  const [editing, setEditing] = useState<{ eventId: string; eventTitle: string; tier: AdminTier } | null>(
    null,
  );
  const [editName, setEditName] = useState("");
  const [editPriceLkr, setEditPriceLkr] = useState("");
  const [editCapacity, setEditCapacity] = useState("");
  const [editMax, setEditMax] = useState("");

  async function load() {
    setLoading(true);
    try {
      const list = await fetchAdminEvents();
      setEvents(list);
      if (list[0] && !addEventId) setAddEventId(list[0].id);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load ticket categories from backend.",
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

  async function handleAddTier(e: React.FormEvent) {
    e.preventDefault();
    const ev = events.find((x) => x.id === addEventId);
    if (!ev) return;

    const existingCodes = new Set(ev.tiers.map((t) => t.code.toUpperCase()));
    const code = addCode.trim()
      ? addCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "")
      : deriveTierCode(addName, existingCodes);
    const priceMinor = Math.max(100, Math.round(Number(addPriceLkr || 0) * 100));
    const capacity = Math.max(1, Math.floor(Number(addCapacity || 1)));
    const perOrderMax = Math.min(50, Math.max(1, Math.floor(Number(addMax || 6))));

    setBusy(true);
    try {
      await addEventTier(ev.id, {
        code,
        name: addName.trim(),
        priceMinor,
        capacity,
        perOrderMax,
      });
      setShowAdd(false);
      setAddCode("");
      setAddName("");
      setAddPriceLkr("");
      setAddCapacity("");
      setToast({ msg: `Added tier "${addName.trim()}" (${code}) to ${ev.title}.`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to add tier.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleEditTier(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;

    const priceMinor = Math.max(100, Math.round(Number(editPriceLkr || 0) * 100));
    const capacity = Math.max(1, Math.floor(Number(editCapacity || 1)));
    const perOrderMax = Math.min(50, Math.max(1, Math.floor(Number(editMax || 6))));

    setBusy(true);
    try {
      await updateEventTier(editing.tier.id, {
        name: editName.trim(),
        priceMinor,
        capacity,
        perOrderMax,
      });
      const updatedTitle = editing.eventTitle;
      setEditing(null);
      setToast({ msg: `Updated tier "${editName.trim()}" on ${updatedTitle}.`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Failed to update tier.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTier(ev: AdminEvent, tier: AdminTier) {
    setBusy(true);
    try {
      await deleteEventTier(tier.id);
      setToast({ msg: `Deleted tier "${tier.name}" from ${ev.title}.`, type: "success" });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Cannot delete tier.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  const flatRows: Array<{ event: AdminEvent; tier: AdminTier }> = [];
  for (const ev of events) {
    if (eventFilter && ev.id !== eventFilter) continue;
    for (const tier of ev.tiers) {
      if (query.trim()) {
        const q = query.toLowerCase();
        if (
          !tier.name.toLowerCase().includes(q) &&
          !tier.code.toLowerCase().includes(q) &&
          !ev.title.toLowerCase().includes(q)
        ) {
          continue;
        }
      }
      flatRows.push({ event: ev, tier });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Ticket Categories</h1>
          <p className="text-sm text-slate-500">
            Manage PostgreSQL ticket tiers, LKR pricing, total capacity, and remaining allocations across all events.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
          <button
            type="button"
            disabled={events.length === 0}
            onClick={() => setShowAdd(true)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            + Add Ticket Tier
          </button>
        </div>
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
          placeholder="Search tier, code, or event..."
          className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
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
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading ticket categories...
        </div>
      ) : flatRows.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No ticket categories found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Tier Name &amp; Code</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Remaining / Capacity</th>
                <th className="px-4 py-3">Max / Order</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flatRows.map(({ event, tier }) => {
                const soldOrHeld = tier.capacity - tier.available;
                return (
                  <tr key={tier.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-800">{event.title}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">{tier.name}</span>{" "}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                        {tier.code}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatLkr(tier.priceMinor)}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-emerald-700">{tier.available}</span>
                      <span className="text-slate-400"> / {tier.capacity}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{tier.perOrderMax}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setEditing({ eventId: event.id, eventTitle: event.title, tier });
                            setEditName(tier.name);
                            setEditPriceLkr(String(tier.priceMinor / 100));
                            setEditCapacity(String(tier.capacity));
                            setEditMax(String(tier.perOrderMax));
                          }}
                          className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          Edit
                        </button>
                        {soldOrHeld === 0 && event.tiers.length > 1 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteTier(event, tier)}
                            className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <AdminModal title="Add Ticket Tier" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleAddTier(e)} className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Event</label>
              <select
                value={addEventId}
                onChange={(e) => setAddEventId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Tier Name *</label>
                <input
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="VIP Front Row"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Code</label>
                <input
                  value={addCode}
                  onChange={(e) => setAddCode(e.target.value)}
                  placeholder="Auto (e.g. VIP)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono uppercase"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Price (LKR) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={addPriceLkr}
                  onChange={(e) => setAddPriceLkr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Capacity *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={addCapacity}
                  onChange={(e) => setAddCapacity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Max/Order</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={50}
                  value={addMax}
                  onChange={(e) => setAddMax(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg border border-slate-200 px-3 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Saving..." : "Save Tier"}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {editing && (
        <AdminModal
          title={`Edit ${editing.tier.name} (${editing.eventTitle})`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={(e) => void handleEditTier(e)} className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Tier Name *</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Price (LKR)</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={editPriceLkr}
                  onChange={(e) => setEditPriceLkr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Total Capacity (Sold/Held: {editing.tier.capacity - editing.tier.available})
                </label>
                <input
                  required
                  type="number"
                  min={Math.max(1, editing.tier.capacity - editing.tier.available)}
                  value={editCapacity}
                  onChange={(e) => setEditCapacity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Max/Order</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={50}
                  value={editMax}
                  onChange={(e) => setEditMax(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-200 px-3 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Updating..." : "Update Tier"}
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
