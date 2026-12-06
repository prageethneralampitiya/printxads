import { describe, expect, it } from "vitest";
import {
  buildWhatsAppConfirmUrl,
  commitTicketBookingTransaction,
  confirmEventBookingTransaction,
  createOrUpdateR2Event,
  getCartInterest,
  loadEventBySlug,
  MemoryCasStore,
  rejectEventBookingTransaction,
  updateCartInterest,
} from "./events-r2";

describe("ACID + CAP (CP CAS) Event Ticketing", () => {
  it("keeps remaining tickets unchanged when customers add to cart, while tracking other buyers' cart interest", async () => {
    const store = new MemoryCasStore();
    await createOrUpdateR2Event(
      {
        slug: "test-show",
        title: "Test Live Show",
        organizer: "PRINT X ADS.LK",
        date: "2026-12-20T19:00:00.000Z",
        venue: "Nelum Pokuna",
        city: "Colombo",
        summary: "Test",
        tiers: [{ id: "vip", name: "VIP", priceMinor: 500000, available: 5, perOrderMax: 4 }],
      },
      store,
    );

    await updateCartInterest("test-show", "buyer-A", { vip: 2 }, store);
    await updateCartInterest("test-show", "buyer-B", { vip: 1 }, store);

    const ev = await loadEventBySlug("test-show", store);
    expect(ev?.tiers[0]?.available).toBe(5); // Never reduced by cart selection

    // Buyer C checks how many other customers have VIP in cart
    const interestForC = await getCartInterest("test-show", "buyer-C", store);
    expect(interestForC.vip).toEqual({ customers: 2, tickets: 3 });

    // Buyer A excludes their own session
    const interestForA = await getCartInterest("test-show", "buyer-A", store);
    expect(interestForA.vip).toEqual({ customers: 1, tickets: 1 });
  });

  it("prevents overselling on the last ticket under concurrent race conditions", async () => {
    const store = new MemoryCasStore();
    await createOrUpdateR2Event(
      {
        slug: "last-ticket-event",
        title: "Last Ticket Concert",
        organizer: "PRINT X ADS.LK",
        date: "2026-12-25T19:00:00.000Z",
        venue: "Viharamahadevi",
        city: "Colombo",
        summary: "Race test",
        tiers: [{ id: "ga", name: "General", priceMinor: 200000, available: 1, perOrderMax: 5 }],
      },
      store,
    );

    const [r1, r2] = await Promise.all([
      commitTicketBookingTransaction(
        {
          idempotencyKey: "race-buyer-1",
          eventSlug: "last-ticket-event",
          buyerName: "Alice",
          buyerEmail: "alice@example.com",
          buyerPhone: "0771111111",
          paymentMethod: "CARD_SANDBOX",
          quantities: { ga: 1 },
        },
        store,
      ),
      commitTicketBookingTransaction(
        {
          idempotencyKey: "race-buyer-2",
          eventSlug: "last-ticket-event",
          buyerName: "Bob",
          buyerEmail: "bob@example.com",
          buyerPhone: "0772222222",
          paymentMethod: "BANK_TRANSFER",
          receiptUrl: "https://cdn.example.com/receipts/bob.jpg",
          quantities: { ga: 1 },
        },
        store,
      ),
    ]);

    const successes = [r1, r2].filter((r) => r.ok);
    const failures = [r1, r2].filter((r) => !r.ok);

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    const firstFailure = failures[0];
    expect(firstFailure && !firstFailure.ok ? firstFailure.code : "").toBe("INSUFFICIENT_TICKETS");

    const evAfter = await loadEventBySlug("last-ticket-event", store);
    expect(evAfter?.tiers[0]?.available).toBe(0);
  });

  it("supports idempotent retries, admin confirmation with unique Ticket ID + WhatsApp URL, and atomic reject restore", async () => {
    const store = new MemoryCasStore();
    await createOrUpdateR2Event(
      {
        slug: "confirm-test",
        title: "Confirm Test Show",
        organizer: "PRINT X ADS.LK",
        date: "2026-12-30T19:00:00.000Z",
        venue: "Kandy Hall",
        city: "Kandy",
        summary: "Test",
        tiers: [{ id: "t1", name: "Standard", priceMinor: 150000, available: 10, perOrderMax: 5 }],
      },
      store,
    );

    const first = await commitTicketBookingTransaction(
      {
        idempotencyKey: "idem-same",
        eventSlug: "confirm-test",
        buyerName: "Kasun Perera",
        buyerEmail: "kasun@example.com",
        buyerPhone: "0771234567",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://cdn.example.com/receipts/kasun.png",
        quantities: { t1: 2 },
      },
      store,
    );
    expect(first.ok).toBe(true);

    // Retry with same idempotencyKey must NOT deduct again
    const retry = await commitTicketBookingTransaction(
      {
        idempotencyKey: "idem-same",
        eventSlug: "confirm-test",
        buyerName: "Kasun Perera",
        buyerEmail: "kasun@example.com",
        buyerPhone: "0771234567",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://cdn.example.com/receipts/kasun.png",
        quantities: { t1: 2 },
      },
      store,
    );
    expect(retry.ok).toBe(true);
    if (retry.ok) expect(retry.deduplicated).toBe(true);

    const evMid = await loadEventBySlug("confirm-test", store);
    expect(evMid?.tiers[0]?.available).toBe(8);

    if (!first.ok) throw new Error("Expected booking success");
    const confirmed = await confirmEventBookingTransaction(first.booking.id, store);
    expect(confirmed.ok).toBe(true);
    if (!confirmed.ok) throw new Error("Expected confirm success");

    expect(confirmed.booking.status).toBe("CONFIRMED");
    expect(confirmed.booking.ticketIds).toHaveLength(2);
    expect(confirmed.booking.ticketIds[0]).toMatch(/^PX-/);

    const waUrl = buildWhatsAppConfirmUrl(confirmed.booking);
    expect(waUrl).toContain("https://wa.me/94771234567?text=");
    expect(decodeURIComponent(waUrl)).toContain("Kasun Perera");
    expect(decodeURIComponent(waUrl)).toContain(confirmed.booking.ticketIds[0]);

    // Test reject restores availability on another booking
    const second = await commitTicketBookingTransaction(
      {
        idempotencyKey: "idem-reject",
        eventSlug: "confirm-test",
        buyerName: "Nimal",
        buyerEmail: "nimal@example.com",
        buyerPhone: "0712223334",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://cdn.example.com/receipts/nimal.png",
        quantities: { t1: 3 },
      },
      store,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new Error("Expected second booking");
    expect((await loadEventBySlug("confirm-test", store))?.tiers[0]?.available).toBe(5);

    const rejected = await rejectEventBookingTransaction(second.booking.id, store);
    expect(rejected.ok).toBe(true);
    expect((await loadEventBySlug("confirm-test", store))?.tiers[0]?.available).toBe(8);
  });
});
