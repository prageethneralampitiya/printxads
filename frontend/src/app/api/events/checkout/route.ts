import { NextResponse } from "next/server";
import { API_BASE, fetchEvent, mapApiEvent, type ApiEvent } from "@/lib/api";
import { sendBrevoEmail } from "@/lib/brevo";
import { commitTicketBookingTransaction } from "@/lib/events-r2";
import { isR2Configured } from "@/lib/r2";

export const dynamic = "force-dynamic";

type CheckoutPaymentChoice = "CARD_SANDBOX" | "BANK_TRANSFER";

interface CheckoutLineSummary {
  tierId: string;
  tierName: string;
  qty: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      idempotencyKey?: string;
      eventId?: string;
      eventSlug?: string;
      buyerName?: string;
      buyerEmail?: string;
      buyerPhone?: string;
      paymentMethod?: CheckoutPaymentChoice;
      cardSandboxOutcome?: "SUCCESS" | "FAILED" | "GATEWAY";
      clientOrigin?: string;
      quantities?: Record<string, number>;
      items?: Array<{ tierId: string; quantity: number }>;
      holdIds?: string[];
      receiptUrl?: string;
    };

    if (!body.eventSlug || !body.buyerName || !body.buyerEmail || !body.buyerPhone) {
      return NextResponse.json(
        { ok: false, error: "Buyer name, email, phone, and event are required." },
        { status: 400 },
      );
    }

    const paymentMethod: CheckoutPaymentChoice =
      body.paymentMethod === "CARD_SANDBOX" ? "CARD_SANDBOX" : "BANK_TRANSFER";

    // Card Payment Sandbox: Failed / Not Completed option aborts before touching DB
    if (paymentMethod === "CARD_SANDBOX" && body.cardSandboxOutcome === "FAILED") {
      return NextResponse.json(
        {
          ok: false,
          code: "PAYMENT_FAILED",
          message:
            "Sandbox test: Card payment was NOT completed. No booking was created.",
        },
        { status: 402 },
      );
    }

    if (paymentMethod === "BANK_TRANSFER" && !body.receiptUrl) {
      return NextResponse.json(
        { ok: false, error: "Please upload your bank transfer receipt before submitting." },
        { status: 400 },
      );
    }

    // Resolve event & tiers from NestJS PostgreSQL backend
    let backendEvent: ApiEvent;
    try {
      const evRes = await fetch(`${API_BASE}/events/${encodeURIComponent(body.eventSlug)}`, {
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
      });
      if (evRes.status === 404) {
        return NextResponse.json({ ok: false, code: "EVENT_NOT_FOUND", error: "Event not found." }, { status: 404 });
      }
      if (!evRes.ok) {
        return NextResponse.json(
          { ok: false, error: "Unable to reach the booking server. Please try again shortly." },
          { status: 503 },
        );
      }
      backendEvent = (await evRes.json()) as ApiEvent;
    } catch {
      if (!isR2Configured()) {
        return NextResponse.json(
          { ok: false, error: "Booking database service is currently unavailable. Please try again shortly." },
          { status: 503 },
        );
      }
      // NestJS PostgreSQL backend is unreachable — fall back to Cloudflare R2 ACID booking transaction
      const quantities: Record<string, number> = { ...(body.quantities ?? {}) };
      if (Array.isArray(body.items)) {
        for (const item of body.items) {
          quantities[item.tierId] = (quantities[item.tierId] ?? 0) + item.quantity;
        }
      }
      const r2Res = await commitTicketBookingTransaction({
        idempotencyKey:
          body.idempotencyKey || `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        eventSlug: body.eventSlug,
        buyerName: body.buyerName,
        buyerEmail: body.buyerEmail,
        buyerPhone: body.buyerPhone,
        paymentMethod,
        quantities,
        receiptUrl: body.receiptUrl,
        paymentNote:
          paymentMethod === "CARD_SANDBOX"
            ? "Card Payment (Sandbox Complete)"
            : "Bank Transfer Receipt Uploaded",
      });
      if (!r2Res.ok) {
        const status =
          r2Res.code === "INSUFFICIENT_TICKETS" || r2Res.code === "CONCURRENCY_CONFLICT"
            ? 409
            : r2Res.code === "EVENT_NOT_FOUND"
              ? 404
              : 400;
        return NextResponse.json({ ok: false, code: r2Res.code, error: r2Res.message }, { status });
      }
      return NextResponse.json({
        ok: true,
        booking: r2Res.booking,
        event: r2Res.event,
        reference: r2Res.booking.id,
      });
    }

    const items: Array<{ tierId: string; quantity: number }> =
      Array.isArray(body.items) && body.items.length > 0
        ? body.items.filter((i) => i.quantity > 0)
        : Object.entries(body.quantities ?? {})
            .filter(([, q]) => typeof q === "number" && q > 0)
            .map(([tierId, quantity]) => ({ tierId, quantity }));

    if (items.length === 0) {
      return NextResponse.json({ ok: false, error: "Select at least one ticket." }, { status: 400 });
    }

    const idempotencyKey =
      body.idempotencyKey || `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const backendMethod: "CARD_GATEWAY" | "BANK_TRANSFER" =
      paymentMethod === "CARD_SANDBOX" ? "CARD_GATEWAY" : "BANK_TRANSFER";

    let checkoutRes: Response;
    try {
      checkoutRes = await fetch(`${API_BASE}/ticketing/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          eventId: body.eventId || backendEvent.id,
          items,
          ...(Array.isArray(body.holdIds) && body.holdIds.length > 0 ? { holdIds: body.holdIds } : {}),
          buyerName: body.buyerName.trim(),
          buyerEmail: body.buyerEmail.trim(),
          buyerWhatsapp: body.buyerPhone.trim(),
          paymentMethod: backendMethod,
          ...(paymentMethod === "BANK_TRANSFER" && body.receiptUrl ? { receiptUrl: body.receiptUrl } : {}),
        }),
      });
    } catch {
      if (!isR2Configured()) {
        return NextResponse.json(
          { ok: false, error: "Booking database service is currently unavailable. Please try again shortly." },
          { status: 503 },
        );
      }
      // NestJS PostgreSQL backend is unreachable — fall back to Cloudflare R2 ACID booking transaction
      const quantities: Record<string, number> = { ...(body.quantities ?? {}) };
      if (Array.isArray(body.items)) {
        for (const item of body.items) {
          quantities[item.tierId] = (quantities[item.tierId] ?? 0) + item.quantity;
        }
      }
      const r2Res = await commitTicketBookingTransaction({
        idempotencyKey:
          body.idempotencyKey || `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        eventSlug: body.eventSlug,
        buyerName: body.buyerName,
        buyerEmail: body.buyerEmail,
        buyerPhone: body.buyerPhone,
        paymentMethod,
        quantities,
        receiptUrl: body.receiptUrl,
        paymentNote:
          paymentMethod === "CARD_SANDBOX"
            ? "Card Payment (Sandbox Complete)"
            : "Bank Transfer Receipt Uploaded",
      });
      if (!r2Res.ok) {
        const status =
          r2Res.code === "INSUFFICIENT_TICKETS" || r2Res.code === "CONCURRENCY_CONFLICT"
            ? 409
            : r2Res.code === "EVENT_NOT_FOUND"
              ? 404
              : 400;
        return NextResponse.json({ ok: false, code: r2Res.code, error: r2Res.message }, { status });
      }
      return NextResponse.json({
        ok: true,
        booking: r2Res.booking,
        event: r2Res.event,
        reference: r2Res.booking.id,
      });
    }

    const checkoutData = (await checkoutRes.json().catch(() => ({}))) as {
      bookingId?: string;
      reference?: string;
      status?: string;
      totalMinor?: number;
      deduplicated?: boolean;
      receiptUrl?: string | null;
      tickets?: Array<{ code: string; qrToken: string; tierName: string }>;
      message?: string | string[];
    };

    if (!checkoutRes.ok || !checkoutData.reference) {
      const msg = Array.isArray(checkoutData.message)
        ? checkoutData.message[0]
        : checkoutData.message || "Could not complete ticket booking.";
      return NextResponse.json(
        {
          ok: false,
          code: checkoutRes.status === 409 ? "INSUFFICIENT_TICKETS" : "CHECKOUT_ERROR",
          error: msg,
        },
        { status: checkoutRes.status || 400 },
      );
    }

    const tierMap = new Map(backendEvent.tiers.map((t) => [t.id, t]));
    const lines: CheckoutLineSummary[] = items.map((item) => {
      const tier = tierMap.get(item.tierId);
      const unitPriceMinor = tier?.priceMinor ?? 0;
      return {
        tierId: item.tierId,
        tierName: tier?.name ?? "Ticket",
        qty: item.quantity,
        unitPriceMinor,
        lineTotalMinor: unitPriceMinor * item.quantity,
      };
    });

    const totalMinor = checkoutData.totalMinor ?? lines.reduce((s, l) => s + l.lineTotalMinor, 0);
    const reference = checkoutData.reference;
    const totalLkr = `LKR ${(totalMinor / 100).toLocaleString("en-LK")}`;
    const appBase = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const ticketViewUrl = `${appBase}/tickets/${encodeURIComponent(reference)}?email=${encodeURIComponent(body.buyerEmail.trim().toLowerCase())}`;

    const linesHtml = lines
      .map(
        (l) =>
          `<tr>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;">${l.tierName}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:center;">${l.qty}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:right;">LKR ${(l.lineTotalMinor / 100).toLocaleString("en-LK")}</td>
          </tr>`,
      )
      .join("");

    let emailResult: Awaited<ReturnType<typeof sendBrevoEmail>> | null = null;
    if (!checkoutData.deduplicated) {
      if (paymentMethod === "BANK_TRANSFER") {
        emailResult = await sendBrevoEmail({
          toEmail: body.buyerEmail.trim(),
          toName: body.buyerName.trim(),
          subject: `Booking Received (Not Yet Confirmed) — ${backendEvent.title} [${reference}]`,
          htmlContent: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
                <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1.4px;color:#fbbf24;font-weight:700;">PRINT X ADS.LK · BOOKING RECEIVED</p>
                <h2 style="margin:6px 0 0;font-size:20px;">Bank Transfer Booking Received (Pending Confirmation)</h2>
              </div>
              <div style="padding:24px;color:#0f172a;">
                <p style="margin:0 0 12px;">Hi <strong>${body.buyerName.trim()}</strong>,</p>
                <p style="margin:0 0 14px;color:#475569;font-size:14px;">
                  Thank you! This email confirms that your ticket booking request and bank transfer receipt for <strong>${backendEvent.title}</strong> have been <strong>received</strong>.
                </p>
                <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#92400e;">
                  <strong>Important:</strong> Your tickets are <strong>NOT YET CONFIRMED</strong>. Our team will verify your bank transfer receipt and send your official confirmation &amp; QR tickets shortly.
                </div>
                <p style="margin:0 0 12px;font-size:13px;color:#334155;">
                  <strong>Booking Reference:</strong> ${reference}<br/>
                  <strong>Event:</strong> ${backendEvent.title}<br/>
                  <strong>Venue:</strong> ${backendEvent.venue}, ${backendEvent.city}<br/>
                  <strong>Total Amount:</strong> ${totalLkr}<br/>
                  ${body.receiptUrl ? `<strong>Uploaded Bank Receipt URL:</strong> <a href="${body.receiptUrl}" style="color:#0284c7;word-break:break-all;">${body.receiptUrl}</a><br/>` : ""}
                  <strong>Track / View Tickets:</strong> <a href="${ticketViewUrl}" style="color:#0284c7;">${ticketViewUrl}</a>
                </p>
                <table style="width:100%;border-collapse:collapse;margin-top:12px;">
                  <thead>
                    <tr style="background:#f8fafc;">
                      <th style="padding:8px 10px;text-align:left;font-size:12px;color:#64748b;">Tier</th>
                      <th style="padding:8px 10px;text-align:center;font-size:12px;color:#64748b;">Qty</th>
                      <th style="padding:8px 10px;text-align:right;font-size:12px;color:#64748b;">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>${linesHtml}</tbody>
                </table>
              </div>
            </div>
          `,
        });
      } else {
        emailResult = await sendBrevoEmail({
          toEmail: body.buyerEmail.trim(),
          toName: body.buyerName.trim(),
          subject: `Payment Received — Verification In Progress (${backendEvent.title}) [${reference}]`,
          htmlContent: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="background:#0284c7;color:#ffffff;padding:20px 24px;">
                <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1.4px;font-weight:700;">PRINT X ADS.LK · PAYMENT RECEIVED</p>
                <h2 style="margin:6px 0 0;font-size:20px;">Card Payment Received — Verification In Progress</h2>
              </div>
              <div style="padding:24px;color:#0f172a;">
                <p style="margin:0 0 12px;">Hi <strong>${body.buyerName.trim()}</strong>,</p>
                <p style="margin:0 0 14px;color:#475569;font-size:14px;">
                  We have <strong>received your payment (${totalLkr})</strong> for <strong>${backendEvent.title}</strong>.
                </p>
                <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#075985;">
                  <strong>Status:</strong> Payment received (sandbox). Once confirmed, your QR tickets will be active in the Ticket Viewer.
                </div>
                <p style="margin:0 0 12px;font-size:13px;color:#334155;">
                  <strong>Booking Reference:</strong> ${reference}<br/>
                  <strong>Event:</strong> ${backendEvent.title}<br/>
                  <strong>Venue:</strong> ${backendEvent.venue}, ${backendEvent.city}<br/>
                  <strong>Total Paid:</strong> ${totalLkr}<br/>
                  <strong>View Booking &amp; Tickets:</strong> <a href="${ticketViewUrl}" style="color:#0284c7;">${ticketViewUrl}</a>
                </p>
                <table style="width:100%;border-collapse:collapse;margin-top:12px;">
                  <thead>
                    <tr style="background:#f8fafc;">
                      <th style="padding:8px 10px;text-align:left;font-size:12px;color:#64748b;">Tier</th>
                      <th style="padding:8px 10px;text-align:center;font-size:12px;color:#64748b;">Qty</th>
                      <th style="padding:8px 10px;text-align:right;font-size:12px;color:#64748b;">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>${linesHtml}</tbody>
                </table>
              </div>
            </div>
          `,
        });
      }
    }

    const refreshedEvent = (await fetchEvent(body.eventSlug)) ?? mapApiEvent(backendEvent);

    // Build hosted payment gateway session (PayHere Sandbox) for card checkouts
    let paymentSession: {
      bookingReference: string;
      amountFormatted: string;
      currency: string;
      gateway: {
        provider: "PAYHERE" | "WEBXPAY" | "GENERIC";
        actionUrl: string;
        method: "POST" | "GET";
        fields: Record<string, string>;
      };
    } | null = null;

    if (paymentMethod === "CARD_SANDBOX" && checkoutData.bookingId) {
      const originBase = (body.clientOrigin || appBase).replace(/\/$/, "");
      const cleanBuyerEmail = body.buyerEmail.trim().toLowerCase();
      const returnUrl = `${originBase}/checkout/return?reference=${encodeURIComponent(reference)}&email=${encodeURIComponent(cleanBuyerEmail)}`;
      const cancelUrl = `${originBase}/checkout/return?reference=${encodeURIComponent(reference)}&email=${encodeURIComponent(cleanBuyerEmail)}&status=cancelled`;
      try {
        const sessRes = await fetch(`${API_BASE}/payments/session`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId: checkoutData.bookingId,
            returnUrl,
            cancelUrl,
          }),
        });
        if (sessRes.ok) {
          paymentSession = await sessRes.json();
        }
      } catch {
        // Non-fatal fallback if session endpoint is mocked in unit tests
      }
    }

    return NextResponse.json({
      ok: true,
      booking: {
        id: checkoutData.bookingId ?? reference,
        bookingId: checkoutData.bookingId,
        reference,
        status: checkoutData.status ?? (paymentMethod === "CARD_SANDBOX" ? "PENDING_PAYMENT" : "PENDING_MANUAL_REVIEW"),
        eventSlug: backendEvent.slug,
        eventTitle: backendEvent.title,
        eventDate: backendEvent.startsAt,
        eventVenue: backendEvent.venue,
        eventCity: backendEvent.city,
        buyerName: body.buyerName.trim(),
        buyerEmail: body.buyerEmail.trim().toLowerCase(),
        buyerPhone: body.buyerPhone.trim(),
        paymentMethod,
        lines,
        totalMinor,
        receiptUrl: checkoutData.receiptUrl ?? (paymentMethod === "BANK_TRANSFER" ? body.receiptUrl : undefined),
        tickets: checkoutData.tickets ?? [],
      },
      paymentSession,
      event: refreshedEvent,
      emailResult,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 500 },
    );
  }
}
