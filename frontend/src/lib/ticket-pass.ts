import QRCode from "qrcode";
import { formatDate, formatLkr } from "@/lib/format";

export interface TicketPassBooking {
  reference: string;
  status: string;
  totalMinor: number;
  buyerName: string;
  event: {
    title: string;
    startsAt: string;
    venue: string;
    city: string;
  };
  tickets: Array<{
    code: string;
    qrToken: string;
    tierName: string;
    status: string;
    checkedInAt: string | null;
  }>;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function generateHighContrastQrMap(
  tickets: TicketPassBooking["tickets"],
): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  for (const t of tickets) {
    if (t.status === "VALID" && t.qrToken) {
      map[t.code] = await QRCode.toDataURL(t.qrToken, {
        width: 240,
        margin: 2,
        color: { dark: "#000000", light: "#FFFFFF" },
        errorCorrectionLevel: "M",
      });
    }
  }
  return map;
}

export function buildPrintableTicketPassHtml(
  booking: TicketPassBooking,
  qrByCode: Record<string, string>,
): string {
  const title = escapeHtml(booking.event.title);
  const venue = escapeHtml(`${booking.event.venue}, ${booking.event.city}`);
  const starts = escapeHtml(formatDate(booking.event.startsAt));
  const buyer = escapeHtml(booking.buyerName);
  const ref = escapeHtml(booking.reference);
  const total = escapeHtml(formatLkr(booking.totalMinor));

  const cardsHtml = booking.tickets
    .map((tk) => {
      const code = escapeHtml(tk.code);
      const tier = escapeHtml(tk.tierName);
      const status = escapeHtml(tk.status);
      const qrSrc = qrByCode[tk.code];
      const qrBlock =
        booking.status === "CONFIRMED" && tk.status === "VALID" && qrSrc
          ? `<img src="${escapeHtml(qrSrc)}" alt="QR ${code}" width="200" height="200" style="border:1px solid #cbd5e1;padding:6px;background:#fff;" />`
          : `<div style="padding:18px;border:1px dashed #94a3b8;color:#475569;font-size:12px;">QR active only for confirmed valid tickets (${status})</div>`;

      return `
        <section style="border:2px solid #0f172a;border-radius:12px;padding:20px;margin-bottom:18px;page-break-inside:avoid;display:flex;justify-content:space-between;align-items:center;gap:20px;">
          <div>
            <p style="margin:0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#475569;font-weight:700;">PRINT X ADS.LK · EVENT PASS</p>
            <h2 style="margin:6px 0 4px;font-size:20px;color:#0f172a;">${title}</h2>
            <p style="margin:0 0 10px;font-size:13px;color:#334155;">${starts} · ${venue}</p>
            <p style="margin:0 0 4px;font-size:13px;"><strong>Tier:</strong> ${tier}</p>
            <p style="margin:0 0 4px;font-size:13px;"><strong>Attendee:</strong> ${buyer}</p>
            <p style="margin:0 0 4px;font-size:13px;"><strong>Booking Ref:</strong> <span style="font-family:monospace;">${ref}</span></p>
            <p style="margin:6px 0 0;font-family:monospace;font-size:15px;font-weight:700;color:#065f46;">${code}</p>
          </div>
          <div style="text-align:center;flex-shrink:0;">
            ${qrBlock}
          </div>
        </section>
      `;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tickets — ${ref} (${title})</title>
</head>
<body style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:740px;margin:24px auto;padding:0 16px;color:#0f172a;">
  <header style="border-bottom:1px solid #e2e8f0;padding-bottom:14px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:baseline;">
    <div>
      <h1 style="margin:0;font-size:22px;">${title}</h1>
      <p style="margin:4px 0 0;font-size:13px;color:#475569;">Booking ${ref} · ${buyer} · Paid ${total}</p>
    </div>
    <span style="font-size:12px;font-weight:700;text-transform:uppercase;color:#065f46;">${escapeHtml(booking.status)}</span>
  </header>
  ${cardsHtml}
  <footer style="font-size:11px;color:#64748b;text-align:center;margin-top:20px;">
    Present this pass (printed or on your phone) at the venue gate. Each QR code admits one entry.
  </footer>
</body>
</html>`;
}
