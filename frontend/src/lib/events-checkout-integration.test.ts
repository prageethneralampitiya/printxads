import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as checkoutPost } from "@/app/api/events/checkout/route";
import { lookupBooking } from "@/lib/api";

vi.mock("@/lib/brevo", () => ({
  sendBrevoEmail: vi.fn().mockResolvedValue({ ok: true, id: "mock-email-1" }),
}));

describe("Frontend Checkout -> PostgreSQL Backend -> TicketViewer Integration", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("aborts CARD_SANDBOX FAILED with 402 without calling NestJS checkout", async () => {
    const fetchSpy = vi.fn();
    global.fetch = fetchSpy as unknown as typeof fetch;

    const req = new Request("http://localhost:3000/api/events/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventSlug: "colombo-night-live",
        buyerName: "Test Buyer",
        buyerEmail: "buyer@example.com",
        buyerPhone: "0771234567",
        paymentMethod: "CARD_SANDBOX",
        cardSandboxOutcome: "FAILED",
        items: [{ tierId: "tier_1", quantity: 1 }],
      }),
    });

    const res = await checkoutPost(req);
    const data = await res.json();
    expect(res.status).toBe(402);
    expect(data.code).toBe("PAYMENT_FAILED");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("persists BANK_TRANSFER checkout to NestJS PostgreSQL and retrieves the same reference in TicketViewer", async () => {
    const mockEvent = {
      id: "evt_1",
      slug: "colombo-night-live",
      title: "Colombo Night Live",
      startsAt: "2026-12-28T19:00:00.000Z",
      venue: "Nelum Pokuna",
      city: "Colombo",
      summary: "Live show",
      organizer: { name: "PRINT X ADS.LK" },
      tiers: [{ id: "tier_1", code: "GA", name: "General", priceMinor: 250000, available: 20, perOrderMax: 6 }],
    };

    const storedBookings = new Map<string, Record<string, unknown>>();

    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/events/colombo-night-live")) {
        return new Response(JSON.stringify(mockEvent), { status: 200 });
      }
      if (url.endsWith("/ticketing/checkout")) {
        const body = JSON.parse(String(init?.body ?? "{}"));
        expect(body.paymentMethod).toBe("BANK_TRANSFER");
        expect(body.receiptUrl).toBe("https://media.printxads.lk/receipts/test-slip.jpg");
        const ref = "TKT-PG-1001";
        storedBookings.set(ref, {
          reference: ref,
          status: "PENDING_MANUAL_REVIEW",
          totalMinor: 500000,
          currency: "LKR",
          buyerName: body.buyerName,
          event: {
            title: mockEvent.title,
            startsAt: mockEvent.startsAt,
            venue: mockEvent.venue,
            city: mockEvent.city,
          },
          tickets: [
            { code: "QR-1", qrToken: "", tierName: "General", status: "PENDING_CONFIRMATION", checkedInAt: null },
            { code: "QR-2", qrToken: "", tierName: "General", status: "PENDING_CONFIRMATION", checkedInAt: null },
          ],
        });
        return new Response(
          JSON.stringify({
            bookingId: "bk_1",
            reference: ref,
            status: "PENDING_MANUAL_REVIEW",
            totalMinor: 500000,
            deduplicated: false,
            receiptUrl: body.receiptUrl,
            tickets: [
              { code: "QR-1", qrToken: "", tierName: "General" },
              { code: "QR-2", qrToken: "", tierName: "General" },
            ],
          }),
          { status: 201 },
        );
      }
      if (url.endsWith("/ticketing/booking/lookup")) {
        const body = JSON.parse(String(init?.body ?? "{}"));
        const found = storedBookings.get(body.reference);
        if (!found) return new Response(JSON.stringify({ message: "Not found" }), { status: 404 });
        return new Response(JSON.stringify(found), { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    }) as unknown as typeof fetch;

    const req = new Request("http://localhost:3000/api/events/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotencyKey: "idem-front-1",
        eventSlug: "colombo-night-live",
        buyerName: "Saman Kumara",
        buyerEmail: "saman@example.com",
        buyerPhone: "0775551234",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://media.printxads.lk/receipts/test-slip.jpg",
        items: [{ tierId: "tier_1", quantity: 2 }],
      }),
    });

    const res = await checkoutPost(req);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.booking.reference).toBe("TKT-PG-1001");
    expect(data.booking.status).toBe("PENDING_MANUAL_REVIEW");

    // TicketViewer calls lookupBooking() with the exact reference returned by checkout
    const viewed = await lookupBooking(data.booking.reference, "saman@example.com");
    expect(viewed.reference).toBe("TKT-PG-1001");
    expect(viewed.status).toBe("PENDING_MANUAL_REVIEW");
    expect(viewed.tickets).toHaveLength(2);
  });

  it("returns 503 error instead of creating an ephemeral booking when backend is unavailable", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("ECONNREFUSED")) as unknown as typeof fetch;

    const req = new Request("http://localhost:3000/api/events/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventSlug: "colombo-night-live",
        buyerName: "Test Buyer",
        buyerEmail: "buyer@example.com",
        buyerPhone: "0771234567",
        paymentMethod: "CARD_SANDBOX",
        cardSandboxOutcome: "SUCCESS",
        items: [{ tierId: "tier_1", quantity: 1 }],
      }),
    });

    const res = await checkoutPost(req);
    const data = await res.json();
    expect(res.status).toBe(503);
    expect(data.ok).toBe(false);
    expect(data.error).toContain("unavailable");
  });

  it("blocks local card simulation (SUCCESS/FAILED) when running in live production mode", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENT_SANDBOX", "false");
    vi.stubEnv("NEXT_PUBLIC_PAYMENT_SANDBOX", "false");

    try {
      const req = new Request("http://localhost:3000/api/events/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventSlug: "colombo-night-live",
          buyerName: "Live Buyer",
          buyerEmail: "live@example.com",
          buyerPhone: "0771234567",
          paymentMethod: "CARD_SANDBOX",
          cardSandboxOutcome: "SUCCESS",
          items: [{ tierId: "tier_1", quantity: 1 }],
        }),
      });

      const res = await checkoutPost(req);
      const data = await res.json();
      expect(res.status).toBe(403);
      expect(data.code).toBe("SANDBOX_DISABLED");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
