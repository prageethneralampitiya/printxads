import { describe, expect, it } from "vitest";
import {
  buildPrintableTicketPassHtml,
  generateHighContrastQrMap,
  type TicketPassBooking,
} from "./ticket-pass";

describe("Printable & Offline Ticket Pass Generator", () => {
  it("generates embedded QR data URLs for confirmed tickets and escapes XSS payloads", async () => {
    const booking: TicketPassBooking = {
      reference: "TKT-PASS-99",
      status: "CONFIRMED",
      totalMinor: 500000,
      buyerName: 'Malicious <script>alert("xss")</script> Buyer',
      event: {
        title: "Colombo Jazz & Blues <Live>",
        startsAt: "2026-12-28T19:00:00.000Z",
        venue: "Nelum Pokuna",
        city: "Colombo",
      },
      tickets: [
        {
          code: "QR-PASS-1",
          qrToken: "QR-PASS-1.0123456789abcdef0123456789abcdef",
          tierName: "VIP Pass",
          status: "VALID",
          checkedInAt: null,
        },
      ],
    };

    const qrMap = await generateHighContrastQrMap(booking.tickets);
    expect(qrMap["QR-PASS-1"]).toMatch(/^data:image\/png;base64,/);

    const html = buildPrintableTicketPassHtml(booking, qrMap);
    expect(html).toContain("TKT-PASS-99");
    expect(html).toContain("QR-PASS-1");
    expect(html).toContain("data:image/png;base64,");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
  });

  it("withholds QR image rendering when booking is not yet CONFIRMED", () => {
    const pendingBooking: TicketPassBooking = {
      reference: "TKT-PEND-1",
      status: "PENDING_MANUAL_REVIEW",
      totalMinor: 250000,
      buyerName: "Pending Buyer",
      event: {
        title: "Jazz Night",
        startsAt: "2026-12-28T19:00:00.000Z",
        venue: "Nelum Pokuna",
        city: "Colombo",
      },
      tickets: [
        {
          code: "QR-PEND-1",
          qrToken: "",
          tierName: "General",
          status: "PENDING_CONFIRMATION",
          checkedInAt: null,
        },
      ],
    };

    const html = buildPrintableTicketPassHtml(pendingBooking, {});
    expect(html).not.toContain("<img ");
    expect(html).toContain("QR active only for confirmed valid tickets");
  });
});
