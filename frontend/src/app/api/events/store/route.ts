import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminSession } from "@/lib/admin-auth";
import { API_BASE, mapApiEvent, type ApiEvent } from "@/lib/api";
import { loadBookingsWithETag, loadEventsWithETag } from "@/lib/events-r2";

export const dynamic = "force-dynamic";

const STAFF_COOKIE_NAME = "px_staff_session";

/**
 * Legacy /api/events/store compatibility endpoint.
 * All event & booking persistence now lives exclusively in PostgreSQL via the NestJS backend.
 * Reads proxy to NestJS; writes are disabled (410 Gone) so no bookings can be written to R2 or memory.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeBookings = searchParams.get("bookings") === "1";

    if (!includeBookings) {
      try {
        const evRes = await fetch(`${API_BASE}/events`, {
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
        });
        if (evRes.ok) {
          const apiEvents = (await evRes.json()) as ApiEvent[];
          return NextResponse.json(
            { events: apiEvents.map(mapApiEvent) },
            { headers: { "Cache-Control": "no-store" } },
          );
        }
      } catch {
        // Fall through to Cloudflare R2 event store
      }
      const { data: r2Events } = await loadEventsWithETag();
      return NextResponse.json(
        { events: r2Events },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const cookieStore = await cookies();
    const staffToken = cookieStore.get(STAFF_COOKIE_NAME)?.value;
    if (!staffToken) {
      const admin = await getAdminSession();
      if (admin) {
        const [{ data: r2Events }, { data: r2Bookings }] = await Promise.all([
          loadEventsWithETag(),
          loadBookingsWithETag(),
        ]);
        return NextResponse.json(
          { events: r2Events, bookings: r2Bookings },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
    }

    const authHeaders = {
      "Content-Type": "application/json",
      Cookie: `${STAFF_COOKIE_NAME}=${staffToken}`,
    };

    const [evRes, bkRes] = await Promise.all([
      fetch(`${API_BASE}/admin/events`, { cache: "no-store", headers: authHeaders }),
      fetch(`${API_BASE}/ticketing/admin/bookings`, { cache: "no-store", headers: authHeaders }),
    ]);

    if (evRes.status === 401 || bkRes.status === 401) {
      return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
    }
    if (!evRes.ok || !bkRes.ok) {
      return NextResponse.json(
        { error: "Unable to load events and bookings from the PostgreSQL backend." },
        { status: 503 },
      );
    }

    const apiEvents = (await evRes.json()) as ApiEvent[];
    const apiBookings = (await bkRes.json()) as Array<{
      id: string;
      reference: string;
      eventId: string;
      buyerName: string;
      buyerEmail: string;
      buyerWhatsapp: string;
      totalMinor: number;
      status: string;
      createdAt: string;
      event: { title: string; slug: string; startsAt: string; venue: string };
      tickets: Array<{
        id: string;
        code: string;
        status: string;
        checkedInAt: string | null;
        tier: { id: string; name: string; priceMinor: number };
      }>;
      payments: Array<{
        method: string;
        status: string;
        receiptUrl?: string | null;
      }>;
    }>;

    // Map PostgreSQL bookings to the legacy shape for any remaining read-only admin widgets
    const mappedBookings = apiBookings.map((b) => {
      const grouped = new Map<string, { tierId: string; tierName: string; qty: number; unitPriceMinor: number; lineTotalMinor: number }>();
      const checkedInTickets: Record<string, string> = {};
      for (const tk of b.tickets) {
        const existing = grouped.get(tk.tier.id);
        if (existing) {
          existing.qty += 1;
          existing.lineTotalMinor += tk.tier.priceMinor;
        } else {
          grouped.set(tk.tier.id, {
            tierId: tk.tier.id,
            tierName: tk.tier.name,
            qty: 1,
            unitPriceMinor: tk.tier.priceMinor,
            lineTotalMinor: tk.tier.priceMinor,
          });
        }
        if (tk.checkedInAt) {
          checkedInTickets[tk.code] = tk.checkedInAt;
        }
      }
      const primaryPayment = b.payments[0];
      return {
        id: b.reference,
        bookingId: b.id,
        idempotencyKey: b.id,
        eventSlug: b.event.slug,
        eventTitle: b.event.title,
        eventDate: b.event.startsAt,
        eventVenue: b.event.venue,
        eventCity: "",
        buyerName: b.buyerName,
        buyerEmail: b.buyerEmail,
        buyerPhone: b.buyerWhatsapp,
        paymentMethod: primaryPayment?.method === "BANK_TRANSFER" ? "BANK_TRANSFER" : "CARD_SANDBOX",
        status:
          b.status === "CONFIRMED"
            ? "CONFIRMED"
            : b.status === "CANCELLED" || b.status === "REFUNDED"
              ? "REJECTED"
              : b.status === "PENDING_MANUAL_REVIEW"
                ? "WAITING_CONFIRMATION"
                : "PAYMENT_RECEIVED_PENDING_CONFIRM",
        lines: Array.from(grouped.values()),
        totalMinor: b.totalMinor,
        receiptUrl: primaryPayment?.receiptUrl ?? undefined,
        ticketIds: b.tickets.map((t) => t.code),
        checkedInTickets,
        createdAt: b.createdAt,
      };
    });

    return NextResponse.json(
      { events: apiEvents.map(mapApiEvent), bookings: mappedBookings },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Booking database service is currently unavailable." },
      { status: 503 },
    );
  }
}

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Legacy R2 event store mutations are disabled. Use the NestJS PostgreSQL admin APIs (/v1/admin/events, /v1/ticketing/admin/*, /v1/payments/*).",
    },
    { status: 410 },
  );
}
