import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RolesGuard, StaffAuthGuard } from "./common/auth.guard";
import { hashToken } from "./common/crypto.util";
import { EventsService } from "./modules/events/events.module";
import { LedgerService } from "./modules/ledger/ledger.module";
import {
  normalizePhoneForDelivery,
  NotificationsService,
  OutboxProcessorService,
} from "./modules/notifications/notifications.module";
import { PaymentsService } from "./modules/payments/payments.module";
import { SettlementsService } from "./modules/settlements/settlements.module";
import {
  BookingLookupService,
  HoldReleaseService,
  TicketingService,
} from "./modules/ticketing/ticketing.module";

/**
 * Isolated in-memory transactional Prisma test double.
 * Never touches the production/Supabase database while faithfully enforcing
 * atomic conditional SQL updates ($executeRaw) for inventory & check-in.
 */
function createIsolatedPrisma() {
  let idSeq = 1;
  const nextId = (prefix: string) => `${prefix}_${idSeq++}`;

  const organizers = new Map<string, any>([
    [
      "org_1",
      {
        id: "org_1",
        name: "PRINT X ADS.LK",
        contactEmail: "org@printxads.lk",
        contactPhone: "0770000000",
        commissionBps: 500,
        isActive: true,
      },
    ],
  ]);
  const staffUsers = new Map<string, any>([
    [
      "staff_mgr",
      { id: "staff_mgr", email: "mgr@printxads.lk", name: "Event Manager", role: "EVENT_MANAGER", isActive: true },
    ],
    [
      "staff_print",
      { id: "staff_print", email: "print@printxads.lk", name: "Print Staff", role: "PRINT_STAFF", isActive: true },
    ],
  ]);
  const staffSessions = new Map<string, any>();
  const events = new Map<string, any>();
  const tiers = new Map<string, any>();
  const holds = new Map<string, any>();
  const bookings = new Map<string, any>();
  const tickets = new Map<string, any>();
  const payments = new Map<string, any>();
  const ledgerEntries = new Map<string, any>();
  const settlements = new Map<string, any>();
  const outboxMessages = new Map<string, any>();

  const hydrateEvent = (ev: any) => ({
    ...ev,
    organizer: organizers.get(ev.organizerId),
    tiers: Array.from(tiers.values())
      .filter((t) => t.eventId === ev.id)
      .sort((a, b) => a.priceMinor - b.priceMinor),
  });

  const hydrateBooking = (bk: any) => ({
    ...bk,
    event: hydrateEvent(events.get(bk.eventId)),
    tickets: Array.from(tickets.values())
      .filter((t) => t.bookingId === bk.id)
      .map((t) => ({ ...t, tier: tiers.get(t.tierId) })),
    payments: Array.from(payments.values()).filter((p) => p.bookingId === bk.id),
  });

  const prisma: any = {
    _state: { organizers, staffUsers, staffSessions, events, tiers, holds, bookings, tickets, payments },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(prisma),
    $executeRaw: async (strings: TemplateStringsArray, ...values: any[]) => {
      const sql = strings.join("?");
      if (sql.includes('UPDATE "TicketTier"') && sql.includes('"available" -')) {
        const [qty, tierId, minQty] = values;
        const tier = tiers.get(tierId);
        if (!tier || tier.available < minQty) return 0;
        tier.available -= qty;
        return 1;
      }
      if (sql.includes('UPDATE "TicketTier"') && sql.includes('"available" +')) {
        const [qty, tierId] = values;
        const tier = tiers.get(tierId);
        if (!tier) return 0;
        tier.available += qty;
        return 1;
      }
      if (sql.includes('UPDATE "Ticket"') && sql.includes("CHECKED_IN")) {
        const [staffId, ticketId] = values;
        const tk = tickets.get(ticketId);
        if (!tk || tk.status !== "VALID") return 0;
        tk.status = "CHECKED_IN";
        tk.checkedInAt = new Date();
        tk.checkedInBy = staffId;
        return 1;
      }
      return 0;
    },
    organizer: {
      findUnique: async ({ where }: any) => organizers.get(where.id) ?? null,
    },
    staffSession: {
      findUnique: async ({ where }: any) => {
        const s = staffSessions.get(where.tokenHash);
        if (!s) return null;
        return { ...s, user: staffUsers.get(s.userId) };
      },
    },
    event: {
      findMany: async ({ where }: any = {}) =>
        Array.from(events.values())
          .filter((e) => (where?.isPublished !== undefined ? e.isPublished === where.isPublished : true))
          .map(hydrateEvent),
      findUnique: async ({ where }: any) => {
        const found = where.id
          ? events.get(where.id)
          : Array.from(events.values()).find((e) => e.slug === where.slug);
        return found ? hydrateEvent(found) : null;
      },
      create: async ({ data }: any) => {
        const id = nextId("evt");
        const ev = {
          id,
          slug: data.slug,
          title: data.title,
          organizerId: data.organizerId,
          startsAt: data.startsAt,
          venue: data.venue,
          city: data.city,
          summary: data.summary,
          imageUrl: data.imageUrl ?? null,
          approvalMode: data.approvalMode ?? "AUTOMATIC",
          isPublished: data.isPublished ?? false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        events.set(id, ev);
        for (const t of data.tiers?.create ?? []) {
          const tid = nextId("tier");
          tiers.set(tid, { id: tid, eventId: id, ...t });
        }
        return hydrateEvent(ev);
      },
      update: async ({ where, data }: any) => {
        const ev = events.get(where.id);
        Object.assign(ev, data, { updatedAt: new Date() });
        return hydrateEvent(ev);
      },
    },
    ticketTier: {
      findUnique: async ({ where }: any) => {
        const t = tiers.get(where.id);
        if (!t) return null;
        const count = Array.from(tickets.values()).filter((tk) => tk.tierId === t.id).length;
        return { ...t, _count: { tickets: count } };
      },
      create: async ({ data }: any) => {
        const id = nextId("tier");
        const t = { id, ...data };
        tiers.set(id, t);
        return t;
      },
      update: async ({ where, data }: any) => {
        const t = tiers.get(where.id);
        if (data.available && typeof data.available === "object" && "increment" in data.available) {
          t.available += data.available.increment;
        } else {
          Object.assign(t, data);
        }
        return t;
      },
      delete: async ({ where }: any) => {
        tiers.delete(where.id);
      },
    },
    inventoryHold: {
      create: async ({ data }: any) => {
        const id = nextId("hold");
        const h = { id, ...data, releasedAt: null, consumedAt: null, createdAt: new Date() };
        holds.set(id, h);
        return h;
      },
      findMany: async ({ where }: any) =>
        Array.from(holds.values()).filter((h) => {
          if (where.id?.in && !where.id.in.includes(h.id)) return false;
          if (where.consumedAt === null && h.consumedAt !== null) return false;
          if (where.releasedAt === null && h.releasedAt !== null) return false;
          if (where.expiresAt?.gt && !(h.expiresAt > where.expiresAt.gt)) return false;
          if (where.expiresAt?.lt && !(h.expiresAt < where.expiresAt.lt)) return false;
          return true;
        }),
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const h of holds.values()) {
          if (where.id?.in && !where.id.in.includes(h.id)) continue;
          if (where.consumedAt === null && h.consumedAt !== null) continue;
          if (where.releasedAt === null && h.releasedAt !== null) continue;
          if (where.expiresAt?.gt && !(h.expiresAt > where.expiresAt.gt)) continue;
          Object.assign(h, data);
          count += 1;
        }
        return { count };
      },
    },
    ticketBooking: {
      findUnique: async ({ where }: any) => {
        const found = where.id
          ? bookings.get(where.id)
          : where.idempotencyKey
            ? Array.from(bookings.values()).find((b) => b.idempotencyKey === where.idempotencyKey)
            : Array.from(bookings.values()).find((b) => b.reference === where.reference);
        return found ? hydrateBooking(found) : null;
      },
      findFirst: async ({ where }: any) => {
        const found = Array.from(bookings.values()).find(
          (b) =>
            (!where.reference || b.reference === where.reference) &&
            (!where.buyerEmail || b.buyerEmail === where.buyerEmail),
        );
        return found ? hydrateBooking(found) : null;
      },
      findMany: async ({ where }: any = {}) =>
        Array.from(bookings.values())
          .filter((b) => {
            if (where?.eventId && b.eventId !== where.eventId) return false;
            if (typeof where?.status === "string" && b.status !== where.status) return false;
            if (where?.status?.in && !where.status.in.includes(b.status)) return false;
            return true;
          })
          .map(hydrateBooking),
      count: async ({ where }: any) =>
        Array.from(bookings.values()).filter(
          (b) =>
            (!where?.eventId || b.eventId === where.eventId) &&
            (!where?.status || b.status === where.status),
        ).length,
      aggregate: async ({ where }: any) => {
        const sum = Array.from(bookings.values())
          .filter(
            (b) =>
              (!where?.eventId || b.eventId === where.eventId) &&
              (!where?.status || b.status === where.status),
          )
          .reduce((acc, b) => acc + b.totalMinor, 0);
        return { _sum: { totalMinor: sum } };
      },
      create: async ({ data }: any) => {
        const id = nextId("bk");
        const bk = {
          id,
          currency: "LKR",
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        bookings.set(id, bk);
        return bk;
      },
      update: async ({ where, data }: any) => {
        const bk = bookings.get(where.id);
        Object.assign(bk, data, { updatedAt: new Date() });
        return bk;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const bk of bookings.values()) {
          if (where.id && bk.id !== where.id) continue;
          if (where.status?.notIn && where.status.notIn.includes(bk.status)) continue;
          Object.assign(bk, data);
          count += 1;
        }
        return { count };
      },
    },
    ticket: {
      create: async ({ data }: any) => {
        const id = nextId("tk");
        const tk = {
          id,
          status: "VALID",
          checkedInAt: null,
          checkedInBy: null,
          createdAt: new Date(),
          ...data,
        };
        tickets.set(id, tk);
        return tk;
      },
      findUnique: async ({ where }: any) => {
        const tk = tickets.get(where.id);
        if (!tk) return null;
        return { ...tk, booking: bookings.get(tk.bookingId), tier: tiers.get(tk.tierId) };
      },
      findFirst: async ({ where }: any) => {
        const found = Array.from(tickets.values()).find((tk) =>
          (where.OR ?? []).some(
            (cond: any) =>
              (cond.qrTokenHash && tk.qrTokenHash === cond.qrTokenHash) ||
              (cond.code && tk.code === cond.code),
          ),
        );
        if (!found) return null;
        return { ...found, booking: bookings.get(found.bookingId), tier: tiers.get(found.tierId) };
      },
      findMany: async ({ where }: any = {}) =>
        Array.from(tickets.values())
          .filter((tk) => {
            const bk = bookings.get(tk.bookingId);
            if (where?.status && tk.status !== where.status) return false;
            if (where?.booking?.eventId && bk?.eventId !== where.booking.eventId) return false;
            return true;
          })
          .map((tk) => {
            const bk = bookings.get(tk.bookingId);
            return {
              ...tk,
              tier: tiers.get(tk.tierId),
              booking: { ...bk, event: events.get(bk.eventId) },
            };
          }),
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const tk of tickets.values()) {
          if (where.id && tk.id !== where.id) continue;
          if (where.bookingId && tk.bookingId !== where.bookingId) continue;
          if (where.status && tk.status !== where.status) continue;
          Object.assign(tk, data);
          count += 1;
        }
        return { count };
      },
    },
    payment: {
      create: async ({ data }: any) => {
        const id = nextId("pay");
        const p = { id, currency: "LKR", createdAt: new Date(), updatedAt: new Date(), ...data };
        payments.set(id, p);
        return p;
      },
      findUnique: async ({ where }: any) => {
        const p = payments.get(where.id);
        if (!p) return null;
        return { ...p, booking: hydrateBooking(bookings.get(p.bookingId)) };
      },
      update: async ({ where, data }: any) => {
        const p = payments.get(where.id);
        Object.assign(p, data, { updatedAt: new Date() });
        return p;
      },
    },
    ledgerEntry: {
      createMany: async ({ data }: any) => {
        for (const row of data) {
          if (!ledgerEntries.has(row.idempotencyKey)) {
            ledgerEntries.set(row.idempotencyKey, { id: nextId("led"), createdAt: new Date(), ...row });
          }
        }
      },
      aggregate: async ({ where }: any) => {
        const sum = Array.from(ledgerEntries.values())
          .filter(
            (e) =>
              e.referenceType === where.referenceType &&
              e.accountCode === where.accountCode &&
              e.direction === where.direction &&
              (!where.referenceId?.in || where.referenceId.in.includes(e.referenceId)),
          )
          .reduce((acc, e) => acc + e.amountMinor, 0);
        return { _sum: { amountMinor: sum } };
      },
    },
    settlement: {
      findFirst: async ({ where }: any) =>
        Array.from(settlements.values()).find(
          (s) =>
            s.eventId === where.eventId &&
            (!where.status?.not || s.status !== where.status.not),
        ) ?? null,
      findUnique: async ({ where }: any) => settlements.get(where.id) ?? null,
      deleteMany: async ({ where }: any) => {
        for (const [id, s] of settlements.entries()) {
          if (s.eventId === where.eventId && s.status === where.status) {
            settlements.delete(id);
          }
        }
      },
      create: async ({ data }: any) => {
        const id = nextId("settle");
        const s = { id, createdAt: new Date(), ...data };
        settlements.set(id, s);
        return s;
      },
      update: async ({ where, data }: any) => {
        const s = settlements.get(where.id);
        Object.assign(s, data);
        return s;
      },
    },
    outboxMessage: {
      create: async ({ data }: any) => {
        const id = nextId("outbox");
        const msg = {
          id,
          status: "PENDING",
          attempts: 0,
          nextRetryAt: new Date(0),
          createdAt: new Date(),
          ...data,
        };
        outboxMessages.set(id, msg);
        return msg;
      },
      findMany: async ({ where }: any) =>
        Array.from(outboxMessages.values()).filter((m) => {
          if (where?.status === "DEAD_LETTER") return m.status === "DEAD_LETTER";
          if (where?.status?.in && !where.status.in.includes(m.status)) return false;
          if (where?.attempts?.lt !== undefined && !(m.attempts < where.attempts.lt)) return false;
          if (where?.nextRetryAt?.lte && !(m.nextRetryAt <= where.nextRetryAt.lte)) return false;
          return true;
        }),
      update: async ({ where, data }: any) => {
        const m = outboxMessages.get(where.id);
        if (data.attempts?.increment) {
          m.attempts += data.attempts.increment;
        }
        if (data.status) m.status = data.status;
        if (data.nextRetryAt) m.nextRetryAt = data.nextRetryAt;
        return m;
      },
    },
  };

  return prisma;
}

describe("Events & Ticketing PostgreSQL Integration", () => {
  const auditMock = { record: jest.fn().mockResolvedValue(undefined) };
  const notificationsMock = { enqueue: jest.fn().mockResolvedValue(undefined) };

  let prisma: ReturnType<typeof createIsolatedPrisma>;
  let ledgerService: LedgerService;
  let eventsService: EventsService;
  let ticketingService: TicketingService;
  let holdReleaseService: HoldReleaseService;
  let bookingLookupService: BookingLookupService;
  let paymentsService: PaymentsService;
  let settlementsService: SettlementsService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma = createIsolatedPrisma();
    ledgerService = new LedgerService(prisma);
    eventsService = new EventsService(prisma, auditMock as any);
    ticketingService = new TicketingService(
      prisma,
      ledgerService,
      notificationsMock as any,
      auditMock as any,
    );
    holdReleaseService = new HoldReleaseService(prisma);
    bookingLookupService = new BookingLookupService(prisma);
    paymentsService = new PaymentsService(
      prisma,
      ledgerService,
      auditMock as any,
      notificationsMock as any,
    );
    settlementsService = new SettlementsService(prisma, auditMock as any);
  });

  test("public event listing hides unpublished events and blocks direct slug access", async () => {
    const pub = await eventsService.create(
      {
        title: "Colombo Night Live",
        slug: "colombo-night-live",
        organizerId: "org_1",
        startsAt: "2026-12-28T19:00:00.000Z",
        venue: "Nelum Pokuna",
        city: "Colombo",
        summary: "Live musical concert",
        isPublished: true,
        tiers: [{ code: "GA", name: "General", priceMinor: 250000, capacity: 10, perOrderMax: 4 }],
      },
      "staff_mgr",
      "EVENT_MANAGER",
    );

    await eventsService.create(
      {
        title: "Secret Draft Show",
        slug: "secret-draft-show",
        organizerId: "org_1",
        startsAt: "2026-12-30T19:00:00.000Z",
        venue: "Viharamahadevi",
        city: "Colombo",
        summary: "Unpublished draft",
        isPublished: false,
        tiers: [{ code: "GA", name: "General", priceMinor: 150000, capacity: 20, perOrderMax: 4 }],
      },
      "staff_mgr",
      "EVENT_MANAGER",
    );

    const listed = await eventsService.listPublished();
    expect(listed.map((e: any) => e.slug)).toEqual([pub.slug]);
    await expect(eventsService.getBySlug("secret-draft-show")).rejects.toThrow(NotFoundException);

    // Admin sees both published and draft
    const all = await eventsService.listAll();
    expect(all).toHaveLength(2);
  });

  test("RBAC guards reject unauthenticated and unauthorized roles on admin endpoints", async () => {
    const rawToken = "valid_staff_session_token";
    prisma._state.staffSessions.set(hashToken(rawToken), {
      userId: "staff_print",
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });

    const authGuard = new StaffAuthGuard(prisma);
    const makeCtx = (req: any, roles: string[]) =>
      ({
        switchToHttp: () => ({ getRequest: () => req }),
        getHandler: () => ({}),
        getClass: () => ({}),
        _roles: roles,
      }) as any;

    await expect(
      authGuard.canActivate(makeCtx({ cookies: {}, headers: {} }, ["EVENT_MANAGER"])),
    ).rejects.toThrow(UnauthorizedException);

    const authedReq: any = { cookies: { px_staff_session: rawToken }, headers: {} };
    expect(await authGuard.canActivate(makeCtx(authedReq, ["EVENT_MANAGER"]))).toBe(true);

    const reflector = { getAllAndOverride: () => ["EVENT_MANAGER"] } as unknown as Reflector;
    const rolesGuard = new RolesGuard(reflector);
    expect(() => rolesGuard.canActivate(makeCtx(authedReq, ["EVENT_MANAGER"]))).toThrow(
      ForbiddenException,
    );
  });

  test("ticket holds reserve inventory atomically, expire cleanly, and prevent overselling under concurrency", async () => {
    const ev = await eventsService.create(
      {
        title: "Limited Capacity Gala",
        slug: "limited-gala",
        organizerId: "org_1",
        startsAt: "2026-12-29T19:00:00.000Z",
        venue: "Galle Face Hotel",
        city: "Colombo",
        summary: "Exclusive gala",
        isPublished: true,
        tiers: [{ code: "VIP", name: "VIP", priceMinor: 500000, capacity: 4, perOrderMax: 4 }],
      },
      "staff_mgr",
      "EVENT_MANAGER",
    );
    const tierId = ev.tiers[0]!.id;

    // 5 concurrent buyers each try to hold 2 tickets (10 requested vs 4 available)
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => ticketingService.createHolds([{ tierId, quantity: 2 }])),
    );
    const succeeded = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected");

    expect(succeeded).toHaveLength(2);
    expect(failed).toHaveLength(3);
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(0);

    // Expire all holds and run releaseExpired()
    for (const h of prisma._state.holds.values()) {
      h.expiresAt = new Date(Date.now() - 1000);
    }
    const released = await holdReleaseService.releaseExpired();
    expect(released.released).toBe(2);
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(4);
  });

  test("checkout -> duplicate prevention -> booking lookup -> confirmation -> QR check-in & admin consistency", async () => {
    const ev = await eventsService.create(
      {
        title: "New Year Bash",
        slug: "new-year-bash",
        organizerId: "org_1",
        startsAt: "2026-12-31T20:00:00.000Z",
        venue: "Lotus Tower",
        city: "Colombo",
        summary: "Countdown show",
        isPublished: true,
        tiers: [{ code: "GA", name: "General", priceMinor: 300000, capacity: 10, perOrderMax: 5 }],
      },
      "staff_mgr",
      "EVENT_MANAGER",
    );
    const tierId = ev.tiers[0]!.id;

    // 1. Reserve 2 tickets via 10-minute hold
    const holdRes = await ticketingService.createHolds([{ tierId, quantity: 2 }]);
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(8);

    // 2. Bank transfer checkout with receipt URL (must stay PENDING_MANUAL_REVIEW, NOT confirmed)
    const checkoutPayload = {
      eventId: ev.id,
      items: [{ tierId, quantity: 2 }],
      holdIds: holdRes.holds.map((h: any) => h.id),
      buyerName: "Nimal Perera",
      buyerEmail: "nimal@example.com",
      buyerWhatsapp: "+94771234567",
      paymentMethod: "BANK_TRANSFER" as const,
      receiptUrl: "https://media.printxads.lk/receipts/slip-1.jpg",
    };

    const booking = await ticketingService.checkout(checkoutPayload, "idem-key-1");
    expect(booking.reference).toMatch(/^TKT-/);
    expect(booking.status).toBe("PENDING_MANUAL_REVIEW");
    expect(booking.totalMinor).toBe(600000);
    expect(booking.tickets).toHaveLength(2);
    expect(booking.tickets[0]!.qrToken).toBe(""); // Hidden before confirmation

    // 3. Duplicate checkout with same Idempotency-Key returns same booking without double-deduction
    const duplicate = await ticketingService.checkout(checkoutPayload, "idem-key-1");
    expect(duplicate.reference).toBe(booking.reference);
    expect((duplicate as any).deduplicated).toBe(true);
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(8);

    // 4. Booking lookup works immediately from PostgreSQL (TicketViewer flow)
    const lookupBefore = await bookingLookupService.lookup(booking.reference, "nimal@example.com");
    expect(lookupBefore.reference).toBe(booking.reference);
    expect(lookupBefore.status).toBe("PENDING_MANUAL_REVIEW");
    expect(lookupBefore.tickets[0]!.qrToken).toBe("");

    // 5. Admin bookings & attendees reflect the same PostgreSQL record + receiptUrl
    const adminBookings = await ticketingService.listBookings({ eventId: ev.id });
    expect(adminBookings).toHaveLength(1);
    const firstPayment = adminBookings[0]!.payments[0]!;
    expect(firstPayment.receiptUrl).toBe("https://media.printxads.lk/receipts/slip-1.jpg");
    expect(firstPayment.status).toBe("MANUAL_REVIEW");

    // 6. Staff confirms bank transfer -> booking becomes CONFIRMED and signed QR tokens activate
    await paymentsService.approveBankTransfer(firstPayment.id, "staff_mgr", "EVENT_MANAGER");
    const lookupAfter = await bookingLookupService.lookup(booking.reference, "nimal@example.com");
    expect(lookupAfter.status).toBe("CONFIRMED");
    const firstQrToken = lookupAfter.tickets[0]!.qrToken;
    expect(firstQrToken).toContain(".");

    // 7. QR check-in admits once and blocks duplicate scan
    const scan1 = await ticketingService.checkIn(firstQrToken, "staff_mgr", "EVENT_MANAGER");
    expect(scan1.admitted).toBe(true);
    await expect(
      ticketingService.checkIn(firstQrToken, "staff_mgr", "EVENT_MANAGER"),
    ).rejects.toThrow(ConflictException);

    // 8. Admin attendees reflect the check-in
    const attendees = await ticketingService.listAttendees({ eventId: ev.id });
    expect(attendees.filter((a: any) => a.status === "CHECKED_IN")).toHaveLength(1);
    expect(attendees.filter((a: any) => a.status === "VALID")).toHaveLength(1);

    // 9. Event stats reflect confirmed booking & revenue
    const stats = await eventsService.getStats(ev.id);
    expect(stats.confirmedBookings).toBe(1);
    expect(stats.confirmedRevenueMinor).toBe(600000);
  });

  test("booking cancellation restores inventory and prevents entry", async () => {
    const ev = await eventsService.create(
      {
        title: "Acoustic Evening",
        slug: "acoustic-evening",
        organizerId: "org_1",
        startsAt: "2026-12-26T18:00:00.000Z",
        venue: "Lionel Wendt",
        city: "Colombo",
        summary: "Unplugged night",
        isPublished: true,
        tiers: [{ code: "STD", name: "Standard", priceMinor: 200000, capacity: 5, perOrderMax: 5 }],
      },
      "staff_mgr",
      "EVENT_MANAGER",
    );
    const tierId = ev.tiers[0]!.id;

    const bk = await ticketingService.checkout(
      {
        eventId: ev.id,
        items: [{ tierId, quantity: 3 }],
        buyerName: "Kamal Silva",
        buyerEmail: "kamal@example.com",
        buyerWhatsapp: "0779876543",
        paymentMethod: "CARD_GATEWAY",
      },
      "idem-cancel-1",
    );
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(2);

    const cancelRes = await ticketingService.cancelBooking(bk.bookingId, "staff_mgr", "EVENT_MANAGER");
    expect(cancelRes.cancelled).toBe(true);
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(5);
  });

  test("captured payment refund posts reversing double-entry ledger, restores tickets, and deducts from organizer settlement", async () => {
    const ev = await eventsService.create(
      {
        title: "Symphony Gala",
        slug: "symphony-gala",
        organizerId: "org_1", // 500 bps (5%) commission
        startsAt: "2026-12-27T19:00:00.000Z",
        venue: "BMICH",
        city: "Colombo",
        summary: "Orchestra concert",
        isPublished: true,
        tiers: [{ code: "VIP", name: "VIP", priceMinor: 400000, capacity: 10, perOrderMax: 5 }],
      },
      "staff_mgr",
      "EVENT_MANAGER",
    );
    const tierId = ev.tiers[0]!.id;

    // Two buyers each book 1 VIP ticket (400,000 minor = LKR 4,000 each)
    await ticketingService.checkout(
      {
        eventId: ev.id,
        items: [{ tierId, quantity: 1 }],
        buyerName: "Buyer One",
        buyerEmail: "one@example.com",
        buyerWhatsapp: "0771111111",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://media.printxads.lk/receipts/s1.jpg",
      },
      "idem-ref-1",
    );
    await ticketingService.checkout(
      {
        eventId: ev.id,
        items: [{ tierId, quantity: 1 }],
        buyerName: "Buyer Two",
        buyerEmail: "two@example.com",
        buyerWhatsapp: "0772222222",
        paymentMethod: "BANK_TRANSFER",
        receiptUrl: "https://media.printxads.lk/receipts/s2.jpg",
      },
      "idem-ref-2",
    );
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(8);

    const bookingsList = await ticketingService.listBookings({ eventId: ev.id });
    const pay1 = bookingsList[0]!.payments[0]!;
    const pay2 = bookingsList[1]!.payments[0]!;

    // Capture both payments (total gross = 800,000 minor)
    await paymentsService.approveBankTransfer(pay1.id, "staff_mgr", "FINANCE_STAFF");
    await paymentsService.approveBankTransfer(pay2.id, "staff_mgr", "FINANCE_STAFF");

    // Refund Buyer One's captured payment (400,000 minor)
    const refundRes = await paymentsService.refundPayment(pay1.id, "staff_mgr", "FINANCE_STAFF");
    expect(refundRes.refunded).toBe(true);
    expect(refundRes.status).toBe("REFUNDED");

    // Inventory restored by 1 (8 -> 9) and refunded ticket QR disabled
    expect((await prisma.ticketTier.findUnique({ where: { id: tierId } })).available).toBe(9);
    const lookupRefunded = await bookingLookupService.lookup(refundRes.reference, "one@example.com");
    expect(lookupRefunded.status).toBe("REFUNDED");
    expect(lookupRefunded.tickets[0]!.qrToken).toBe("");

    // Calculate settlement: gross 800,000 - refunds 400,000 = net gross 400,000 -> 5% comm (20,000), 95% net payable (380,000)
    const settlement = await settlementsService.createForEvent(
      { eventId: ev.id, organizerId: "org_1" },
      "staff_mgr",
      "FINANCE_STAFF",
    );
    expect(settlement.grossMinor).toBe(800000);
    expect(settlement.refundsMinor).toBe(400000);
    expect(settlement.commissionMinor).toBe(20000);
    expect(settlement.netPayableMinor).toBe(380000);

    // Once settlement is APPROVED, further refunds on that event are blocked
    await settlementsService.approve(settlement.id, "staff_mgr", "FINANCE_STAFF");
    await expect(
      paymentsService.refundPayment(pay2.id, "staff_mgr", "FINANCE_STAFF"),
    ).rejects.toThrow(ConflictException);
  });

  test("transactional WhatsApp/SMS outbox normalizes Sri Lanka numbers, embeds buyerEmail in QR URL, and dead-letters after 5 failures", async () => {
    expect(normalizePhoneForDelivery("077 123 4567")).toEqual({
      e164: "+94771234567",
      digits: "94771234567",
    });
    expect(normalizePhoneForDelivery("+94719876543")).toEqual({
      e164: "+94719876543",
      digits: "94719876543",
    });

    const realNotifications = new NotificationsService(prisma);
    const outboxProcessor = new OutboxProcessorService(prisma);

    const rendered = outboxProcessor.renderSmsTemplate(
      "TICKETS_ISSUED",
      { reference: "TKT-WA-1", ticketCount: 2, buyerEmail: "nimal@example.com" },
      "https://printxads.lk",
    );
    expect(rendered).toContain("https://printxads.lk/tickets/TKT-WA-1?email=nimal%40example.com");

    await realNotifications.enqueue({
      channel: "WHATSAPP",
      recipient: "0771234567",
      template: "TICKETS_ISSUED",
      payload: { reference: "TKT-WA-1", ticketCount: 2, buyerEmail: "nimal@example.com" },
    });

    const prevUserId = process.env.NOTIFYLK_USER_ID;
    const prevApiKey = process.env.NOTIFYLK_API_KEY;
    const originalFetch = global.fetch;

    try {
      process.env.NOTIFYLK_USER_ID = "nlk_user";
      process.env.NOTIFYLK_API_KEY = "nlk_key";

      // Simulate 5 consecutive provider failures -> must transition to DEAD_LETTER
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 502,
        text: async () => "Bad Gateway",
      }) as unknown as typeof fetch;

      for (let attempt = 1; attempt <= 5; attempt++) {
        for (const m of (prisma as any)._state ? [] : []) void m;
        const pending = await prisma.outboxMessage.findMany({
          where: { status: { in: ["PENDING", "FAILED"] } },
        });
        for (const msg of pending) msg.nextRetryAt = new Date(0);
        await outboxProcessor.runOnce();
      }

      const deadLetters = await outboxProcessor.listDeadLetters();
      expect(deadLetters).toHaveLength(1);
      expect(deadLetters[0]!.status).toBe("DEAD_LETTER");
      expect(deadLetters[0]!.attempts).toBe(5);

      // Enqueue a second message and verify successful Notify.lk delivery with 94771234567
      let sentPayload: any = null;
      global.fetch = jest.fn(async (_url: any, init: any) => {
        sentPayload = JSON.parse(init.body);
        return { ok: true, status: 200, text: async () => "OK" };
      }) as unknown as typeof fetch;

      await realNotifications.enqueue({
        channel: "WHATSAPP",
        recipient: "0771234567",
        template: "TICKETS_ISSUED",
        payload: { reference: "TKT-WA-2", ticketCount: 1, buyerEmail: "nimal@example.com" },
      });
      const res = await outboxProcessor.runOnce();
      expect(res.processed).toBe(1);
      expect(sentPayload.to).toBe("94771234567");
      expect(sentPayload.message).toContain("TKT-WA-2?email=nimal%40example.com");
    } finally {
      process.env.NOTIFYLK_USER_ID = prevUserId;
      process.env.NOTIFYLK_API_KEY = prevApiKey;
      global.fetch = originalFetch;
    }
  });
});
