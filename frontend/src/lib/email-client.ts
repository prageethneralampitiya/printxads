"use client";

export type TicketBookingStage =
  | "WAITING_FOR_PAYMENT"
  | "PAYMENT_RECEIVED"
  | "PAYMENT_ACCEPTED"
  | "TICKET_PROCESSING"
  | "TICKET_CONFIRMED"
  | "PAYMENT_REJECTED";

export async function sendVerificationOtp(email: string, name?: string): Promise<{
  ok: boolean;
  challengeToken?: string;
  sentViaBrevo?: boolean;
  configured?: boolean;
  error?: string;
}> {
  const res = await fetch("/api/auth/email-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "send_verification", email, name }),
  });
  return res.json();
}

export async function sendResetOtp(email: string): Promise<{
  ok: boolean;
  challengeToken?: string;
  sentViaBrevo?: boolean;
  configured?: boolean;
  error?: string;
}> {
  const res = await fetch("/api/auth/email-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "send_reset", email }),
  });
  return res.json();
}

export async function verifyOtpCode(opts: {
  email: string;
  code: string;
  purpose: "verify" | "reset";
  challengeToken: string;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("/api/auth/email-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "verify", ...opts }),
  });
  return res.json();
}

async function postEmail(
  type: "ticket_booking_update" | "payment_receipt" | "print_order_update",
  toEmail: string,
  toName: string | undefined,
  payload: Record<string, unknown>,
): Promise<void> {
  if (!toEmail || !toEmail.includes("@")) return;
  try {
    await fetch("/api/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, toEmail, toName, payload }),
    });
  } catch {
    // Non-blocking notification
  }
}

export function notifyTicketBookingStage(opts: {
  toEmail: string;
  buyerName: string;
  reference: string;
  eventTitle: string;
  stage: TicketBookingStage;
  totalLkr: string;
  ticketCodes?: string[];
  ticketUrl?: string;
}): Promise<void> {
  return postEmail("ticket_booking_update", opts.toEmail, opts.buyerName, opts);
}

export function notifyPaymentReceipt(opts: {
  toEmail: string;
  customerName: string;
  reference: string;
  itemSummary: string;
  paymentMethod: string;
  amountLkr: string;
}): Promise<void> {
  return postEmail("payment_receipt", opts.toEmail, opts.customerName, opts);
}

export function notifyPrintOrderStatus(opts: {
  toEmail: string;
  customerName: string;
  reference: string;
  productName: string;
  quantity: number;
  status: string;
  totalLkr: string;
  trackUrl?: string;
}): Promise<void> {
  return postEmail("print_order_update", opts.toEmail, opts.customerName, opts);
}
