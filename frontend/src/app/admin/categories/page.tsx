"use client";

import { useEffect, useState } from "react";
import type { EventItem, Tier } from "@/data/events";
import { formatLkr } from "@/lib/format";
import { AdminModal, ToastBanner } from "../AdminUi";

export default function AdminCategoriesPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState("");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({
    msg: "",
    type: "success",
  });

  // Add Modal
  const [showAdd, setShowAdd] = useState(false);
  const [addEventSlug, setAddEventSlug] = useState("");
  const [addName, setAddName] = useState("");
  const [addPriceLkr, setAddPriceLkr] = useState("");
  const [addAvailable, setAddAvailable] = useState("");
  const [addMax, setAddMax] = useState("6");

  // Edit Modal
  const [editing, setEditing] = useState<{ eventSlug: string; eventTitle: string; tier: Tier } | null>(
    null,
  );
  const [editName, setEditName] = useState("");
  const [editPriceLkr, setEditPriceLkr] = useState("");
  const [editAvailable, setEditAvailable] = useState("");
  const [editMax, setEditMax] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/events/store", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load ticket categories.");
      const data = (await res.json()) as { events: EventItem[] };
      const list = data.events ?? [];
      setEvents(list);
      if (list[0] && !addEventSlug) setAddEventSlug(list[0].slug);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Failed to load categories.",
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

  async function saveEventTiers(eventSlug: string, nextTiers: Tier[], successMsg: string) {
    try {
      const res = await fetch("/api/events/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_event_tiers", eventSlug, tiers: nextTiers }),
      });
      const payload = (await res.json()) as { ok?: boolean; events?: EventItem[]; error?: string };
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Failed to update ticket categories");
      }
      if (payload.events) setEvents(payload.events);
      setToast({ msg: successMsg, type: "success" });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : "Update failed", type: "error" });
    }
  }

  async function handleAddTier(e: React.FormEvent) {
    e.preventDefault();
    const ev = events.find((x) => x.slug === addEventSlug);
    if (!ev) return;
    const newTier: Tier = {
      id: `${ev.slug}-${Date.now()}`,
      name: addName.trim(),
      priceMinor: Math.max(0, Math.round(Number(addPriceLkr || 0) * 100)),
      available: Math.max(0, Math.floor(Number(addAvailable || 0))),
      perOrderMax: Math.max(1, Math.floor(Number(addMax || 6))),
    };
    await saveEventTiers(ev.slug, [...ev.tiers, newTier], `Added tier "${newTier.name}" to ${ev.title}.`);
    setShowAdd(false);
    setAddName("");
    setAddPriceLkr("");
    setAddAvailable("");
  }

  async function handleEditTier(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const ev = events.find((x) => x.slug === editing.eventSlug);
    if (!ev) return;
    const nextTiers = ev.tiers.map((t) =>
      t.id === editing.tier.id
        ? {
            ...t,
            name: editName.trim(),
            priceMinor: Math.max(0, Math.round(Number(editPriceLkr || 0) * 100)),
            available: Math.max(0, Math.floor(Number(editAvailable || 0))),
            perOrderMax: Math.max(1, Math.floor(Number(editMax || 6))),
          }
        : t,
    );
    await saveEventTiers(ev.slug, nextTiers, `Updated tier "${editName}" on ${ev.title}.`);
    setEditing(null);
  }

  const flatRows: Array<{ event: EventItem; tier: Tier }> = [];
  for (const ev of events) {
    if (eventFilter && ev.slug !== eventFilter) continue;
    for (const tier of ev.tiers) {
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!tier.name.toLowerCase().includes(q) && !ev.title.toLowerCase().includes(q)) continue;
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
            Manage ticket tiers, LKR pricing, and remaining seat allocations across all events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          + Add Ticket Tier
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
          placeholder="Search tier or event..."
          className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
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
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading ticket categories...
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Tier Name</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Remaining</th>
                <th className="px-4 py-3">Max / Order</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flatRows.map(({ event, tier }) => (
                <tr key={`${event.slug}-${tier.id}`} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-800">{event.title}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{tier.name}</td>
                  <td className="px-4 py-3">{formatLkr(tier.priceMinor)}</td>
                  <td className="px-4 py-3 font-bold text-emerald-700">{tier.available}</td>
                  <td className="px-4 py-3 text-slate-600">{tier.perOrderMax}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing({ eventSlug: event.slug, eventTitle: event.title, tier });
                        setEditName(tier.name);
                        setEditPriceLkr(String(tier.priceMinor / 100));
                        setEditAvailable(String(tier.available));
                        setEditMax(String(tier.perOrderMax));
                      }}
                      className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <AdminModal title="Add Ticket Tier" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddTier} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Event</label>
              <select
                value={addEventSlug}
                onChange={(e) => setAddEventSlug(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              >
                {events.map((ev) => (
                  <option key={ev.slug} value={ev.slug}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tier Name *</label>
              <input
                required
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="VIP Front Row"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Price (LKR) *</label>
                <input
                  required
                  type="number"
                  value={addPriceLkr}
                  onChange={(e) => setAddPriceLkr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remaining *</label>
                <input
                  required
                  type="number"
                  value={addAvailable}
                  onChange={(e) => setAddAvailable(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Max/Order</label>
                <input
                  required
                  type="number"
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
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                Save Tier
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
          <form onSubmit={handleEditTier} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tier Name *</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Price (LKR)</label>
                <input
                  required
                  type="number"
                  value={editPriceLkr}
                  onChange={(e) => setEditPriceLkr(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remaining</label>
                <input
                  required
                  type="number"
                  value={editAvailable}
                  onChange={(e) => setEditAvailable(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Max/Order</label>
                <input
                  required
                  type="number"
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
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                Update Tier
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
