import { ConflictException } from "@nestjs/common";
import { PrismaService } from "../src/common/prisma.service";
import { AuditService } from "../src/modules/audit/audit.module";
import { EventsService } from "../src/modules/events/events.module";
import { LedgerService } from "../src/modules/ledger/ledger.module";
import { NotificationsService } from "../src/modules/notifications/notifications.module";
import { PaymentsService } from "../src/modules/payments/payments.module";
import { SettlementsService } from "../src/modules/settlements/settlements.module";
import { BookingLookupService, TicketingService } from "../src/modules/ticketing/ticketing.module";

const testDbUrl = process.env.TEST_DATABASE_URL ?? "";
const isSafeIsolatedTestDb =
  Boolean(testDbUrl) &&
  !testDbUrl.includes("supabase.com") &&
  !testDbUrl.includes("neon.tech");

const describePg = isSafeIsolatedTestDb ? describe : describe.skip;

describePg("Events & Ticketing Real PostgreSQL E2E", () => {
  let prisma: PrismaService;
  let events: EventsService;
  let ticketing: TicketingService;
  let lookup: BookingLookupService;
  let payments: PaymentsService;
  let settlements: SettlementsService;
  let orgId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = testDbUrl;
    prisma = new PrismaService();
    await prisma.$connect();

    const audit = new AuditService(prisma);
    const ledger = new LedgerService(prisma);
    const notifications = new NotificationsService(prisma);

    events = new EventsService(prisma, audit);
    ticketing = new TicketingService(prisma, ledger, notifications, audit);
    lookup = new BookingLookupService(prisma);
    payments = new PaymentsService(prisma, ledger, audit, notifications);
    settlements = new SettlementsService(prisma, audit);

    const org = await prisma.organizer.create({
      data: {
        name: "CI Test Organizer",
        contactEmail: "ci-org@printxads.lk",
        contactPhone: "0770000000",
        commissionBps: 1000,
        isActive: true,
      },
    });
    orgId = org.id;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  test("prevents overselling under 20 concurrent Postgres transactions and reconciles capture + refund ledger", async () => {
    const slug = `ci-jazz-${Date.now()}`;
    const ev = await events.create(
      {
        title: "CI Postgres Concurrency Show",
        slug,
        organizerId: orgId,
        startsAt: "2026-12-30T19:00:00.000Z",
        venue: "Nelum Pokuna",
        city: "Colombo",
        summary: "Real Postgres concurrency & ledger E2E",
        isPublished: true,
        tiers: [{ code: "GA", name: "General", priceMinor: 200000, capacity: 5, perOrderMax: 2 }],
      },
      "ci_staff",
      "SUPER_ADMIN",
    );
    const tierId = ev.tiers[0]!.id;

    // 20 concurrent buyers try to hold 1 ticket each against 5 available seats
    const attempts = await Promise.allSettled(
      Array.from({ length: 20 }, () => ticketing.createHolds([{ tierId, quantity: 1 }])),
    );
    const won = attempts.filter(
      (r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof ticketing.createHolds>>> =>
        r.status === "fulfilled",
    );
    expect(won).toHaveLength(5);

    const afterHolds = await prisma.ticketTier.findUnique({ where: { id: tierId } });
    expect(afterHolds?.available).toBe(0);

    // Checkout 2 of the winning holds
    const hold1 = won[0]!.value.holds[0]!.id;
    const hold2 = won[1]!.value.holds[0]!.id;

    const bk1 = await ticketing.checkout(
      {
        eventId: ev.id,
        items: [{ tierId, quantity: 1 }],
        holdIds: [hold1],
        buyerName: "CI Buyer 1",
        buyerEmail: "ci1@example.com",
        buyerWhatsapp: "0771111111",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://media.printxads.lk/receipts/ci1.jpg",
      },
      `ci-idem-1-${Date.now()}`,
    );
    const bk2 = await ticketing.checkout(
      {
        eventId: ev.id,
        items: [{ tierId, quantity: 1 }],
        holdIds: [hold2],
        buyerName: "CI Buyer 2",
        buyerEmail: "ci2@example.com",
        buyerWhatsapp: "0772222222",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://media.printxads.lk/receipts/ci2.jpg",
      },
      `ci-idem-2-${Date.now()}`,
    );

    const allBk = await ticketing.listBookings({ eventId: ev.id });
    const pay1 = allBk.find((b) => b.reference === bk1.reference)!.payments[0]!;
    const pay2 = allBk.find((b) => b.reference === bk2.reference)!.payments[0]!;

    await payments.approveBankTransfer(pay1.id, "ci_staff", "FINANCE_STAFF");
    await payments.approveBankTransfer(pay2.id, "ci_staff", "FINANCE_STAFF");

    // Check in Buyer 1's signed QR token and verify duplicate scan throws ConflictException
    const viewed1 = await lookup.lookup(bk1.reference, "ci1@example.com");
    const qrToken1 = viewed1.tickets[0]!.qrToken;
    expect(qrToken1).toContain(".");

    const admit = await ticketing.checkIn(qrToken1, "ci_gate", "CHECKIN_OPERATOR");
    expect(admit.admitted).toBe(true);
    await expect(
      ticketing.checkIn(qrToken1, "ci_gate", "CHECKIN_OPERATOR"),
    ).rejects.toThrow(ConflictException);

    // Refund Buyer 2 (not checked in) -> reverses ledger and leaves net 1 ticket (200,000 gross, 20,000 comm, 180,000 net)
    await payments.refundPayment(pay2.id, "ci_staff", "FINANCE_STAFF");
    const draft = await settlements.createForEvent(
      { eventId: ev.id, organizerId: orgId },
      "ci_staff",
      "FINANCE_STAFF",
    );
    expect(draft.grossMinor).toBe(400000);
    expect(draft.refundsMinor).toBe(200000);
    expect(draft.commissionMinor).toBe(20000);
    expect(draft.netPayableMinor).toBe(180000);
  });
});
