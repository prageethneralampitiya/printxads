import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  type TicketBookingStage,
  buildPaymentReceiptEmail,
  buildPrintOrderEmail,
  buildTicketBookingEmail,
  sendBrevoEmail,
} from "@/lib/brevo";

export async function POST(req: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ ok: false, error: "Admin authentication required." }, { status: 401 });
    }
    const body = (await req.json()) as {
      type?: "ticket_booking_update" | "payment_receipt" | "print_order_update";
      toEmail?: string;
      toName?: string;
      payload?: Record<string, unknown>;
    };

    const toEmail = body.toEmail?.trim();
    if (!toEmail || !toEmail.includes("@")) {
      return NextResponse.json({ ok: false, error: "Invalid recipient email." }, { status: 400 });
    }

    const p = body.payload ?? {};

    if (body.type === "ticket_booking_update") {
      const tpl = buildTicketBookingEmail({
        buyerName: String(p.buyerName || body.toName || "Guest"),
        reference: String(p.reference || ""),
        eventTitle: String(p.eventTitle || "Event Booking"),
        stage: (p.stage as TicketBookingStage) || "TICKET_PROCESSING",
        totalLkr: String(p.totalLkr || ""),
        ticketCodes: Array.isArray(p.ticketCodes) ? p.ticketCodes.map(String) : undefined,
        ticketUrl: p.ticketUrl ? String(p.ticketUrl) : undefined,
      });
      const res = await sendBrevoEmail({
        toEmail,
        toName: body.toName,
        subject: tpl.subject,
        htmlContent: tpl.html,
      });
      return NextResponse.json(res, { status: res.configured ? 200 : 200 });
    }

    if (body.type === "payment_receipt") {
      const tpl = buildPaymentReceiptEmail({
        customerName: String(p.customerName || body.toName || "Customer"),
        reference: String(p.reference || ""),
        itemSummary: String(p.itemSummary || "Order Payment"),
        paymentMethod: String(p.paymentMethod || "Online Payment"),
        amountLkr: String(p.amountLkr || ""),
        paidAt: p.paidAt ? String(p.paidAt) : undefined,
      });
      const res = await sendBrevoEmail({
        toEmail,
        toName: body.toName,
        subject: tpl.subject,
        htmlContent: tpl.html,
      });
      return NextResponse.json(res);
    }

    if (body.type === "print_order_update") {
      const tpl = buildPrintOrderEmail({
        customerName: String(p.customerName || body.toName || "Customer"),
        reference: String(p.reference || ""),
        productName: String(p.productName || "Print Job"),
        quantity: Number(p.quantity || 1),
        status: String(p.status || "ORDER_RECEIVED"),
        totalLkr: String(p.totalLkr || ""),
        trackUrl: p.trackUrl ? String(p.trackUrl) : undefined,
      });
      const res = await sendBrevoEmail({
        toEmail,
        toName: body.toName,
        subject: tpl.subject,
        htmlContent: tpl.html,
      });
      return NextResponse.json(res);
    }

    return NextResponse.json({ ok: false, error: "Unsupported email type." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Email send failed." },
      { status: 500 },
    );
  }
}
