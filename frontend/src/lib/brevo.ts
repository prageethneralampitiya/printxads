import crypto from "node:crypto";

export function isBrevoConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY);
}

function getSender() {
  return {
    email: process.env.BREVO_SENDER_EMAIL || "hello@printxads.lk",
    name: process.env.BREVO_SENDER_NAME || "PRINT X ADS.LK",
  };
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapEmailLayout(title: string, badge: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#121022;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#F5F3FF;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#121022;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#17152B;border:1px solid rgba(118,102,255,0.28);border-radius:16px;overflow:hidden;">
        <tr>
          <td style="background:linear-gradient(135deg,#211B70 0%,#30258D 60%,#17152B 100%);padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.1);">
            <div style="font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#a799ff;font-weight:700;">${escapeHtml(badge)}</div>
            <div style="margin-top:6px;font-size:20px;font-weight:800;letter-spacing:1.5px;color:#ffffff;">PRINT X ADS.LK</div>
            <div style="margin-top:4px;font-size:14px;color:rgba(245,243,255,0.8);">${escapeHtml(title)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px;font-size:14px;line-height:1.6;color:#e5e3f5;">
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td style="padding:18px 28px;background:#110f20;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:rgba(245,243,255,0.55);">
            PRINT X ADS.LK · Sri Lanka · WhatsApp: 070 143 4949 · hello@printxads.lk
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendBrevoEmail(opts: {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
}): Promise<{ ok: boolean; configured: boolean; messageId?: string; error?: string }> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    return { ok: false, configured: false, error: "BREVO_API_KEY is not configured." };
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: getSender(),
      to: [{ email: opts.toEmail, name: opts.toName || opts.toEmail }],
      subject: opts.subject,
      htmlContent: opts.htmlContent,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, configured: true, error: `Brevo API ${res.status}: ${text}` };
  }

  const data = (await res.json().catch(() => ({}))) as { messageId?: string };
  return { ok: true, configured: true, messageId: data.messageId };
}

/* ==================== SIGNED STATELESS OTP HELPERS ==================== */

function otpSecret(): string {
  return process.env.AUTH_OTP_SECRET || process.env.BREVO_API_KEY || "printx-local-dev-otp-secret";
}

export function createOtpChallenge(email: string, purpose: "verify" | "reset"): {
  code: string;
  challengeToken: string;
  expiresAt: number;
} {
  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
  const payload = Buffer.from(
    JSON.stringify({ email: email.trim().toLowerCase(), code, purpose, expiresAt }),
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", otpSecret()).update(payload).digest("base64url");
  return { code, challengeToken: `${payload}.${sig}`, expiresAt };
}

export function verifyOtpChallenge(opts: {
  email: string;
  code: string;
  purpose: "verify" | "reset";
  challengeToken: string;
}): { valid: boolean; error?: string } {
  const parts = opts.challengeToken.split(".");
  if (parts.length !== 2) return { valid: false, error: "Invalid verification token." };
  const [payload, sig] = parts as [string, string];
  const expectedSig = crypto.createHmac("sha256", otpSecret()).update(payload).digest("base64url");
  if (sig.length !== expectedSig.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return { valid: false, error: "Invalid verification signature." };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email: string;
      code: string;
      purpose: string;
      expiresAt: number;
    };
    if (Date.now() > parsed.expiresAt) return { valid: false, error: "Code expired. Request a new code." };
    if (parsed.purpose !== opts.purpose) return { valid: false, error: "Code purpose mismatch." };
    if (parsed.email !== opts.email.trim().toLowerCase()) return { valid: false, error: "Email does not match code." };
    if (parsed.code !== opts.code.trim()) return { valid: false, error: "Incorrect 6-digit code." };
    return { valid: true };
  } catch {
    return { valid: false, error: "Malformed verification token." };
  }
}

/* ==================== EMAIL TEMPLATES ==================== */

export function buildVerificationEmail(name: string, code: string) {
  return {
    subject: `${code} is your PRINT X ADS.LK verification code`,
    html: wrapEmailLayout(
      "Account Email Verification",
      "Verification Code",
      `<p>Hi ${escapeHtml(name || "there")},</p>
       <p>Use the 6-digit code below to verify your email address on <strong>PRINT X ADS.LK</strong>:</p>
       <div style="margin:22px 0;padding:18px;text-align:center;background:#211B70;border:1px solid #7666FF;border-radius:12px;">
         <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#ffffff;">${escapeHtml(code)}</span>
       </div>
       <p style="font-size:12px;color:rgba(245,243,255,0.65);">This code expires in 15 minutes. If you didn't request this, you can safely ignore this email.</p>`,
    ),
  };
}

export function buildPasswordResetEmail(email: string, code: string) {
  return {
    subject: `Reset your PRINT X ADS.LK password (${code})`,
    html: wrapEmailLayout(
      "Password Reset Request",
      "Security · Password Reset",
      `<p>We received a password reset request for <strong>${escapeHtml(email)}</strong>.</p>
       <p>Enter this 6-digit reset code to set a new password:</p>
       <div style="margin:22px 0;padding:18px;text-align:center;background:#211B70;border:1px solid #7666FF;border-radius:12px;">
         <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#ffffff;">${escapeHtml(code)}</span>
       </div>
       <p style="font-size:12px;color:rgba(245,243,255,0.65);">This code expires in 15 minutes. If you didn't ask to reset your password, no action is needed.</p>`,
    ),
  };
}

export type TicketBookingStage =
  | "WAITING_FOR_PAYMENT"
  | "PAYMENT_RECEIVED"
  | "PAYMENT_ACCEPTED"
  | "TICKET_PROCESSING"
  | "TICKET_CONFIRMED"
  | "PAYMENT_REJECTED";

const STAGE_COPY: Record<TicketBookingStage, { label: string; headline: string; desc: string; color: string }> = {
  WAITING_FOR_PAYMENT: {
    label: "Waiting for Payment",
    headline: "Your booking is reserved — waiting for payment",
    desc: "Please complete your payment or send your bank transfer slip on WhatsApp (070 143 4949) with your booking reference so we can issue your QR tickets.",
    color: "#fbbf24",
  },
  PAYMENT_RECEIVED: {
    label: "Payment Received",
    headline: "We received your payment details",
    desc: "Our team is verifying your payment now. You will receive your confirmed QR tickets shortly.",
    color: "#38bdf8",
  },
  PAYMENT_ACCEPTED: {
    label: "Payment Accepted",
    headline: "Your payment has been accepted!",
    desc: "Thank you! Your payment is approved and your event tickets are being prepared.",
    color: "#34d399",
  },
  TICKET_PROCESSING: {
    label: "Ticket Booking Processing",
    headline: "Your event tickets are processing",
    desc: "We are finalizing your seat/QR passes and will send your ready tickets right away.",
    color: "#a799ff",
  },
  TICKET_CONFIRMED: {
    label: "Tickets Confirmed & Ready",
    headline: "Your event tickets are confirmed!",
    desc: "Show your QR ticket reference at the venue entrance. Keep this email safe.",
    color: "#34d399",
  },
  PAYMENT_REJECTED: {
    label: "Payment Issue",
    headline: "We could not verify your payment",
    desc: "Please contact our support team on WhatsApp (070 143 4949) with your booking reference to resolve this.",
    color: "#fb7185",
  },
};

export function buildTicketBookingEmail(opts: {
  buyerName: string;
  reference: string;
  eventTitle: string;
  stage: TicketBookingStage;
  totalLkr: string;
  ticketCodes?: string[];
  ticketUrl?: string;
}) {
  const s = STAGE_COPY[opts.stage];
  const codesHtml = opts.ticketCodes?.length
    ? `<div style="margin:16px 0;padding:12px 16px;background:rgba(255,255,255,0.05);border-radius:10px;border:1px solid rgba(255,255,255,0.1);">
         <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#a799ff;">Ticket Code(s)</div>
         <div style="margin-top:6px;font-family:monospace;font-size:13px;color:#ffffff;">${opts.ticketCodes.map(escapeHtml).join(" · ")}</div>
       </div>`
    : "";

  const btnHtml = opts.ticketUrl
    ? `<div style="margin-top:22px;">
         <a href="${escapeHtml(opts.ticketUrl)}" style="display:inline-block;padding:12px 24px;background:#7666FF;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px;">View QR Tickets →</a>
       </div>`
    : "";

  return {
    subject: `[${s.label}] ${opts.eventTitle} (${opts.reference})`,
    html: wrapEmailLayout(
      s.headline,
      `Event Ticket Update · ${s.label}`,
      `<p>Hi ${escapeHtml(opts.buyerName || "Guest")},</p>
       <p>${escapeHtml(s.desc)}</p>
       <table width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#121022;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:14px;">
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Reference</td><td align="right" style="padding:6px 0;font-weight:700;color:#ffffff;">${escapeHtml(opts.reference)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Event</td><td align="right" style="padding:6px 0;font-weight:600;color:#ffffff;">${escapeHtml(opts.eventTitle)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Status</td><td align="right" style="padding:6px 0;font-weight:700;color:${s.color};">${escapeHtml(s.label)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Total Amount</td><td align="right" style="padding:6px 0;font-weight:700;color:#a799ff;">${escapeHtml(opts.totalLkr)}</td></tr>
       </table>
       ${codesHtml}
       ${btnHtml}`,
    ),
  };
}

export function buildPaymentReceiptEmail(opts: {
  customerName: string;
  reference: string;
  itemSummary: string;
  paymentMethod: string;
  amountLkr: string;
  paidAt?: string;
}) {
  return {
    subject: `Payment Receipt · ${opts.amountLkr} (${opts.reference})`,
    html: wrapEmailLayout(
      "Official Payment Receipt",
      "Payment Receipt",
      `<p>Hi ${escapeHtml(opts.customerName || "Customer")},</p>
       <p>Thank you for your payment to <strong>PRINT X ADS.LK</strong>. Here is your receipt:</p>
       <table width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#121022;border:1px solid rgba(52,211,153,0.35);border-radius:12px;padding:14px;">
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Receipt Reference</td><td align="right" style="padding:6px 0;font-weight:700;color:#ffffff;">${escapeHtml(opts.reference)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Description</td><td align="right" style="padding:6px 0;color:#ffffff;">${escapeHtml(opts.itemSummary)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Method</td><td align="right" style="padding:6px 0;color:#ffffff;">${escapeHtml(opts.paymentMethod)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Date</td><td align="right" style="padding:6px 0;color:#ffffff;">${escapeHtml(opts.paidAt || new Date().toLocaleString("en-LK"))}</td></tr>
         <tr><td style="padding:8px 0 2px;border-top:1px solid rgba(255,255,255,0.1);font-weight:700;color:#ffffff;">Amount Paid</td><td align="right" style="padding:8px 0 2px;border-top:1px solid rgba(255,255,255,0.1);font-weight:800;font-size:16px;color:#34d399;">${escapeHtml(opts.amountLkr)}</td></tr>
       </table>`,
    ),
  };
}

export function buildPrintOrderEmail(opts: {
  customerName: string;
  reference: string;
  productName: string;
  quantity: number;
  status: string;
  totalLkr: string;
  trackUrl?: string;
}) {
  return {
    subject: `Print Order Update: ${opts.productName} (${opts.reference})`,
    html: wrapEmailLayout(
      "Print Order Status Update",
      "Print Shop Order",
      `<p>Hi ${escapeHtml(opts.customerName || "Customer")},</p>
       <p>Your print order status has been updated:</p>
       <table width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#121022;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:14px;">
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Order Reference</td><td align="right" style="padding:6px 0;font-weight:700;color:#ffffff;">${escapeHtml(opts.reference)}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Product</td><td align="right" style="padding:6px 0;color:#ffffff;">${escapeHtml(opts.productName)} (×${opts.quantity})</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Current Status</td><td align="right" style="padding:6px 0;font-weight:700;color:#a799ff;">${escapeHtml(opts.status.replace(/_/g, " "))}</td></tr>
         <tr><td style="padding:6px 0;color:rgba(245,243,255,0.6);font-size:12px;">Estimated Total</td><td align="right" style="padding:6px 0;font-weight:700;color:#ffffff;">${escapeHtml(opts.totalLkr)}</td></tr>
       </table>
       ${
         opts.trackUrl
           ? `<div style="margin-top:20px;"><a href="${escapeHtml(opts.trackUrl)}" style="display:inline-block;padding:12px 24px;background:#7666FF;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px;">Track Order Status →</a></div>`
           : ""
       }`,
    ),
  };
}
