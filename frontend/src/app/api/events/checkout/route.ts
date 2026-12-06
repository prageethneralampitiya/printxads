import { NextResponse } from "next/server";
import { sendBrevoEmail } from "@/lib/brevo";
import {
  commitTicketBookingTransaction,
  type BookingPaymentMethod,
} from "@/lib/events-r2";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      idempotencyKey?: string;
      eventSlug?: string;
      buyerName?: string;
      buyerEmail?: string;
      buyerPhone?: string;
      paymentMethod?: BookingPaymentMethod;
      cardSandboxOutcome?: "SUCCESS" | "FAILED";
      quantities?: Record<string, number>;
      receiptUrl?: string;
    };

    if (!body.eventSlug || !body.buyerName || !body.buyerEmail || !body.buyerPhone) {
      return NextResponse.json(
        { error: "Buyer name, email, phone, and event are required." },
        { status: 400 },
      );
    }

    const paymentMethod: BookingPaymentMethod =
      body.paymentMethod === "CARD_SANDBOX" ? "CARD_SANDBOX" : "BANK_TRANSFER";

    // Card Payment Sandbox: Failed / Not Completed option
    if (paymentMethod === "CARD_SANDBOX" && body.cardSandboxOutcome === "FAILED") {
      return NextResponse.json(
        {
          ok: false,
          code: "PAYMENT_FAILED",
          message:
            "Sandbox test: Card payment was NOT completed. No tickets were deducted and no booking was created.",
        },
        { status: 402 },
      );
    }

    if (paymentMethod === "BANK_TRANSFER" && !body.receiptUrl) {
      return NextResponse.json(
        { error: "Please upload your bank transfer receipt before submitting." },
        { status: 400 },
      );
    }

    const idempotencyKey =
      body.idempotencyKey || `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const result = await commitTicketBookingTransaction({
      idempotencyKey,
      eventSlug: body.eventSlug,
      buyerName: body.buyerName,
      buyerEmail: body.buyerEmail,
      buyerPhone: body.buyerPhone,
      paymentMethod,
      quantities: body.quantities ?? {},
      receiptUrl: body.receiptUrl,
      paymentNote:
        paymentMethod === "CARD_SANDBOX"
          ? "Card Payment (Sandbox Complete)"
          : "Bank Transfer Receipt Uploaded",
    });

    if (!result.ok) {
      const status =
        result.code === "INSUFFICIENT_TICKETS" || result.code === "CONCURRENCY_CONFLICT"
          ? 409
          : result.code === "EVENT_NOT_FOUND"
            ? 404
            : 400;
      return NextResponse.json({ ok: false, code: result.code, error: result.message }, { status });
    }

    const { booking, event } = result;
    const totalLkr = `LKR ${(booking.totalMinor / 100).toLocaleString("en-LK")}`;
    const linesHtml = booking.lines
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

    if (!result.deduplicated) {
      if (paymentMethod === "BANK_TRANSFER") {
        emailResult = await sendBrevoEmail({
          toEmail: booking.buyerEmail,
          toName: booking.buyerName,
          subject: `Booking Received (Not Yet Confirmed) — ${booking.eventTitle} [${booking.id}]`,
          htmlContent: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
                <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1.4px;color:#fbbf24;font-weight:700;">PRINT X ADS.LK · BOOKING RECEIVED</p>
                <h2 style="margin:6px 0 0;font-size:20px;">Bank Transfer Booking Received (Pending Confirmation)</h2>
              </div>
              <div style="padding:24px;color:#0f172a;">
                <p style="margin:0 0 12px;">Hi <strong>${booking.buyerName}</strong>,</p>
                <p style="margin:0 0 14px;color:#475569;font-size:14px;">
                  Thank you! This email confirms that your ticket booking request and bank transfer receipt for <strong>${booking.eventTitle}</strong> have been <strong>received</strong>.
                </p>
                <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#92400e;">
                  <strong>Important:</strong> Your tickets are <strong>NOT YET CONFIRMED</strong>. Our team will verify your bank transfer receipt and send your official confirmation &amp; Unique Ticket ID(s) via email and WhatsApp shortly.
                </div>
                <p style="margin:0 0 12px;font-size:13px;color:#334155;">
                  <strong>Booking Reference:</strong> ${booking.id}<br/>
                  <strong>Event:</strong> ${booking.eventTitle}<br/>
                  <strong>Venue:</strong> ${booking.eventVenue}, ${booking.eventCity}<br/>
                  <strong>Total Amount:</strong> ${totalLkr}<br/>
                  <strong>Uploaded Bank Receipt URL:</strong> <a href="${booking.receiptUrl}" style="color:#0284c7;word-break:break-all;">${booking.receiptUrl}</a>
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
          toEmail: booking.buyerEmail,
          toName: booking.buyerName,
          subject: `Money Received — Verification In Progress (${booking.eventTitle}) [${booking.id}]`,
          htmlContent: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="background:#0284c7;color:#ffffff;padding:20px 24px;">
                <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1.4px;font-weight:700;">PRINT X ADS.LK · MONEY RECEIVED</p>
                <h2 style="margin:6px 0 0;font-size:20px;">Card Payment Received — Checking Process</h2>
              </div>
              <div style="padding:24px;color:#0f172a;">
                <p style="margin:0 0 12px;">Hi <strong>${booking.buyerName}</strong>,</p>
                <p style="margin:0 0 14px;color:#475569;font-size:14px;">
                  We have <strong>received your payment (${totalLkr})</strong> for <strong>${booking.eventTitle}</strong>.
                </p>
                <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#075985;">
                  <strong>Status:</strong> Money received. After our checking process, we will inform you and send your confirmed Unique Ticket ID(s) via email &amp; WhatsApp.
                </div>
                <p style="margin:0 0 12px;font-size:13px;color:#334155;">
                  <strong>Booking Reference:</strong> ${booking.id}<br/>
                  <strong>Event:</strong> ${booking.eventTitle}<br/>
                  <strong>Venue:</strong> ${booking.eventVenue}, ${booking.eventCity}<br/>
                  <strong>Total Paid:</strong> ${totalLkr}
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

    return NextResponse.json({
      ok: true,
      booking,
      event,
      emailResult,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 500 },
    );
  }
}
