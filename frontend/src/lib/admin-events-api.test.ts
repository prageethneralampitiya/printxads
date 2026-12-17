import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addEventTier,
  approveSettlement,
  calculateSettlement,
  cancelAdminBooking,
  deleteEventTier,
  fetchAdminBookings,
  fetchAdminEvents,
  fetchSettlements,
  markSettlementPaid,
  reconcilePayment,
  refundPayment,
  updateEventTier,
} from "@/lib/admin-api";

describe("Admin Ticket Categories (Tiers) API Integration", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("loads admin events, adds, updates, and deletes ticket tiers via NestJS /v1/admin/events endpoints", async () => {
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];

    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, method, body });

      if (url.endsWith("/admin/events") && method === "GET") {
        return new Response(
          JSON.stringify([
            {
              id: "evt_1",
              slug: "colombo-jazz-night",
              title: "Colombo Jazz Night",
              organizerId: "org_1",
              startsAt: "2026-12-28T19:00:00.000Z",
              venue: "Nelum Pokuna",
              city: "Colombo",
              summary: "Live jazz",
              approvalMode: "AUTOMATIC",
              isPublished: true,
              createdAt: "2026-12-01T00:00:00.000Z",
              updatedAt: "2026-12-01T00:00:00.000Z",
              organizer: { name: "PRINT X ADS.LK" },
              tiers: [
                {
                  id: "tier_1",
                  eventId: "evt_1",
                  code: "GA",
                  name: "General Admission",
                  priceMinor: 250000,
                  capacity: 150,
                  available: 120,
                  perOrderMax: 6,
                },
              ],
            },
          ]),
          { status: 200 },
        );
      }

      if (url.endsWith("/admin/events/evt_1/tiers") && method === "POST") {
        return new Response(
          JSON.stringify({
            id: "tier_2",
            eventId: "evt_1",
            ...body,
            available: body.capacity,
          }),
          { status: 201 },
        );
      }

      if (url.endsWith("/admin/events/tiers/tier_2") && method === "PATCH") {
        return new Response(
          JSON.stringify({
            id: "tier_2",
            eventId: "evt_1",
            code: "VIP_FRONT",
            name: body.name ?? "VIP Front",
            priceMinor: body.priceMinor ?? 600000,
            capacity: body.capacity ?? 40,
            available: body.capacity ?? 40,
            perOrderMax: body.perOrderMax ?? 4,
          }),
          { status: 200 },
        );
      }

      if (url.endsWith("/admin/events/tiers/tier_2") && method === "DELETE") {
        return new Response(JSON.stringify({ deleted: true, id: "tier_2" }), { status: 200 });
      }

      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }) as unknown as typeof fetch;

    const events = await fetchAdminEvents();
    expect(events).toHaveLength(1);
    expect(events[0]?.tiers[0]?.code).toBe("GA");

    const created = await addEventTier("evt_1", {
      code: "VIP_FRONT",
      name: "VIP Front Row",
      priceMinor: 500000,
      capacity: 30,
      perOrderMax: 4,
    });
    expect(created.id).toBe("tier_2");
    expect(created.available).toBe(30);

    const updated = await updateEventTier("tier_2", {
      capacity: 40,
      priceMinor: 600000,
    });
    expect(updated.capacity).toBe(40);
    expect(updated.priceMinor).toBe(600000);

    const deleted = await deleteEventTier("tier_2");
    expect(deleted.deleted).toBe(true);
    expect(calls.map((c) => c.method)).toEqual(["GET", "POST", "PATCH", "DELETE"]);
  });

  it("reconciles pending payments and cancels unpaid bookings via NestJS /v1/payments and /v1/ticketing/admin", async () => {
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url.endsWith("/ticketing/admin/bookings") && method === "GET") {
        return new Response(
          JSON.stringify([
            {
              id: "bk_1",
              reference: "TKT-PAY-1",
              eventId: "evt_1",
              buyerName: "Ruwan",
              buyerEmail: "ruwan@example.com",
              buyerWhatsapp: "0771112223",
              totalMinor: 250000,
              currency: "LKR",
              status: "PENDING_MANUAL_REVIEW",
              createdAt: "2026-12-17T05:00:00.000Z",
              event: {
                id: "evt_1",
                title: "Colombo Jazz Night",
                slug: "colombo-jazz-night",
                startsAt: "2026-12-28T19:00:00.000Z",
                venue: "Nelum Pokuna",
              },
              tickets: [
                {
                  id: "tk_1",
                  code: "QR-101",
                  status: "VALID",
                  checkedInAt: null,
                  tier: { id: "tier_1", name: "General", code: "GA", priceMinor: 250000 },
                },
              ],
              payments: [
                {
                  id: "pay_1",
                  method: "BANK_TRANSFER",
                  status: "MANUAL_REVIEW",
                  amountMinor: 250000,
                  providerRef: null,
                  receiptUrl: "https://media.printxads.lk/receipts/r1.jpg",
                  verifiedAt: null,
                  createdAt: "2026-12-17T05:00:00.000Z",
                },
              ],
            },
          ]),
          { status: 200 },
        );
      }

      if (url.endsWith("/payments/pay_1/reconcile") && method === "POST") {
        return new Response(JSON.stringify({ id: "pay_1", status: "CAPTURED" }), { status: 200 });
      }

      if (url.endsWith("/ticketing/admin/bookings/bk_2/cancel") && method === "POST") {
        return new Response(
          JSON.stringify({ cancelled: true, id: "bk_2", reference: "TKT-PAY-2" }),
          { status: 200 },
        );
      }

      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }) as unknown as typeof fetch;

    const bookings = await fetchAdminBookings();
    expect(bookings).toHaveLength(1);
    expect(bookings[0]?.payments[0]?.receiptUrl).toContain("r1.jpg");

    const rec = await reconcilePayment("pay_1");
    expect(rec.status).toBe("CAPTURED");

    const cancelled = await cancelAdminBooking("bk_2");
    expect(cancelled.cancelled).toBe(true);
  });

  it("calculates, approves, and marks organizer settlements paid via /v1/settlements", async () => {
    let currentStatus = "DRAFT";

    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      const buildSettlement = () => ({
        id: "st_1",
        organizerId: "org_1",
        eventId: "evt_1",
        grossMinor: 1000000,
        refundsMinor: 0,
        commissionMinor: 50000,
        feesMinor: 0,
        netPayableMinor: 950000,
        status: currentStatus,
        createdAt: "2026-12-17T06:00:00.000Z",
        organizer: { name: "PRINT X ADS.LK" },
        event: { title: "Colombo Jazz Night" },
      });

      if (url.endsWith("/settlements") && method === "POST") {
        currentStatus = "DRAFT";
        return new Response(JSON.stringify(buildSettlement()), { status: 201 });
      }
      if (url.endsWith("/settlements") && method === "GET") {
        return new Response(JSON.stringify([buildSettlement()]), { status: 200 });
      }
      if (url.endsWith("/settlements/st_1/approve") && method === "POST") {
        currentStatus = "APPROVED";
        return new Response(JSON.stringify(buildSettlement()), { status: 200 });
      }
      if (url.endsWith("/settlements/st_1/mark-paid") && method === "POST") {
        currentStatus = "PAID";
        return new Response(JSON.stringify(buildSettlement()), { status: 200 });
      }

      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }) as unknown as typeof fetch;

    const draft = await calculateSettlement({ eventId: "evt_1", organizerId: "org_1" });
    expect(draft.status).toBe("DRAFT");
    expect(draft.netPayableMinor).toBe(950000);

    const approved = await approveSettlement("st_1");
    expect(approved.status).toBe("APPROVED");

    const paid = await markSettlementPaid("st_1");
    expect(paid.status).toBe("PAID");

    const list = await fetchSettlements();
    expect(list[0]?.status).toBe("PAID");
  });

  it("refunds a captured payment via POST /v1/payments/:id/refund", async () => {
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/payments/pay_cap_1/refund") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            refunded: true,
            paymentId: "pay_cap_1",
            bookingId: "bk_cap_1",
            reference: "TKT-REF-1",
            status: "REFUNDED",
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }) as unknown as typeof fetch;

    const res = await refundPayment("pay_cap_1");
    expect(res.refunded).toBe(true);
    expect(res.status).toBe("REFUNDED");
  });
});
