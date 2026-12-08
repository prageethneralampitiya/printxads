import { NextResponse } from "next/server";
import type { EventItem } from "@/data/events";
import { getAdminSession } from "@/lib/admin-auth";
import { sendBrevoEmail } from "@/lib/brevo";
import {
  buildWhatsAppConfirmUrl,
  checkInTicketTransaction,
  confirmEventBookingTransaction,
  createOrUpdateR2Event,
  loadBookingsWithETag,
  loadEventsWithETag,
  rejectEventBookingTransaction,
  updateEventTiersTransaction,
} from "@/lib/events-r2";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeBookings = searchParams.get("bookings") === "1";

    if (includeBookings) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
      }
    }

    const { data: events } = await loadEventsWithETag();
    if (!includeBookings) {
      return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
    }
    const { data: bookings } = await loadBookingsWithETag();
    return NextResponse.json(
      { events, bookings },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load events" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
    }

    const body = (await req.json()) as {
      action?: string;
      event?: EventItem;
      bookingId?: string;
      ticketId?: string;
      eventSlug?: string;
      tiers?: EventItem["tiers"];
    };

    if (body.action === "create_event" && body.event) {
      const ev = body.event;
      if (!ev.slug || !ev.title || !Array.isArray(ev.tiers) || ev.tiers.length === 0) {
        return NextResponse.json(
          { error: "Event slug, title, and at least one ticket tier are required." },
          { status: 400 },
        );
      }
      const events = await createOrUpdateR2Event(ev);
      return NextResponse.json({ ok: true, events });
    }

    if (body.action === "confirm_booking" && body.bookingId) {
      const res = await confirmEventBookingTransaction(body.bookingId);
      if (!res.ok) {
        return NextResponse.json({ error: res.message }, { status: 400 });
      }
      const booking = res.booking;
      const whatsappUrl = buildWhatsAppConfirmUrl(booking);

      const ticketRowsHtml = booking.lines
        .map(
          (l) =>
            `<tr>
              <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;">${l.tierName}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:center;">${l.qty}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:right;">LKR ${(l.lineTotalMinor / 100).toLocaleString("en-LK")}</td>
            </tr>`,
        )
        .join("");

      const emailResult = await sendBrevoEmail({
        toEmail: booking.buyerEmail,
        toName: booking.buyerName,
        subject: `Ticket CONFIRMED: ${booking.eventTitle} [${booking.ticketIds.join(", ")}]`,
        htmlContent: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
            <div style="background:#059669;color:#ffffff;padding:20px 24px;">
              <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1.4px;font-weight:700;">PRINT X ADS.LK · CONFIRMED</p>
              <h2 style="margin:6px 0 0;font-size:20px;">Your Event Tickets Are Confirmed!</h2>
            </div>
            <div style="padding:24px;color:#0f172a;">
              <p style="margin:0 0 12px;">Hi <strong>${booking.buyerName}</strong>,</p>
              <p style="margin:0 0 16px;color:#475569;font-size:14px;">Your payment has been verified and your tickets for <strong>${booking.eventTitle}</strong> are officially confirmed.</p>
              <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:14px 16px;margin:16px 0;">
                <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;font-weight:700;color:#065f46;">Unique Ticket ID(s)</p>
                <p style="margin:0;font-size:16px;font-weight:700;font-family:monospace;color:#047857;">${booking.ticketIds.join("<br/>")}</p>
              </div>
              <p style="margin:0 0 12px;font-size:13px;color:#334155;">
                <strong>Venue:</strong> ${booking.eventVenue}, ${booking.eventCity}<br/>
                <strong>Date:</strong> ${new Date(booking.eventDate).toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" })}<br/>
                <strong>Booking Ref:</strong> ${booking.id}
              </p>
              <table style="width:100%;border-collapse:collapse;margin-top:12px;">
                <thead>
                  <tr style="background:#f8fafc;">
                    <th style="padding:8px 10px;text-align:left;font-size:12px;color:#64748b;">Tier</th>
                    <th style="padding:8px 10px;text-align:center;font-size:12px;color:#64748b;">Qty</th>
                    <th style="padding:8px 10px;text-align:right;font-size:12px;color:#64748b;">Amount</th>
                  </tr>
                </thead>
                <tbody>${ticketRowsHtml}</tbody>
              </table>
              <p style="margin:18px 0 0;font-size:12px;color:#64748b;">Please present your Unique Ticket ID(s) at the venue entrance.</p>
            </div>
          </div>
        `,
      });

      return NextResponse.json({ ok: true, booking, whatsappUrl, emailResult });
    }

    if (body.action === "reject_booking" && body.bookingId) {
      const res = await rejectEventBookingTransaction(body.bookingId);
      if (!res.ok) {
        return NextResponse.json({ error: res.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, booking: res.booking });
    }

    if (body.action === "check_in_ticket" && body.bookingId && body.ticketId) {
      const res = await checkInTicketTransaction(body.bookingId, body.ticketId);
      if (!res.ok) {
        return NextResponse.json({ error: res.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, booking: res.booking });
    }

    if (body.action === "update_event_tiers" && body.eventSlug && Array.isArray(body.tiers)) {
      const res = await updateEventTiersTransaction(body.eventSlug, body.tiers);
      if (!res.ok) {
        return NextResponse.json({ error: res.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, events: res.events });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed" },
      { status: 500 },
    );
  }
}
