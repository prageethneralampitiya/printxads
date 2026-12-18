"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { EventItem } from "@/data/events";
import { createTicketHolds, fetchEvent } from "@/lib/api";
import { formatLkr } from "@/lib/format";
import { uploadMediaFile } from "@/lib/storage-client";
import { fieldErrors, guestSchema } from "@/lib/validation";
import { Button } from "@/components/Button";
import { CardPaymentNoticeModal } from "@/components/CardPaymentNoticeModal";
import { TextField } from "@/components/Field";

interface CheckoutBookingSummary {
  id: string;
  reference: string;
  status: string;
  eventSlug: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  eventCity: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethod: "CARD_SANDBOX" | "BANK_TRANSFER";
  lines: Array<{
    tierId: string;
    tierName: string;
    qty: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }>;
  totalMinor: number;
  receiptUrl?: string;
  tickets?: Array<{ code: string; qrToken: string; tierName: string }>;
}

interface ActiveHold {
  ids: string[];
  expiresAt: string;
  items: Array<{ tierId: string; quantity: number }>;
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function submitGatewayForm(gateway: {
  actionUrl: string;
  method: "POST" | "GET";
  fields: Record<string, string>;
}) {
  const form = document.createElement("form");
  form.method = gateway.method;
  form.action = gateway.actionUrl;
  form.style.display = "none";

  for (const [key, value] of Object.entries(gateway.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

export function TicketPicker({ event: initialEvent }: { event: EventItem & { id?: string } }) {
  const [liveEvent, setLiveEvent] = useState<EventItem & { id?: string }>(initialEvent);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [activeHold, setActiveHold] = useState<ActiveHold | null>(null);
  const [holdRemainingMs, setHoldRemainingMs] = useState<number>(0);
  const [reserving, setReserving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<"CARD_SANDBOX" | "BANK_TRANSFER">("BANK_TRANSFER");
  const [cardNoticeOpen, setCardNoticeOpen] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [bookingResult, setBookingResult] = useState<CheckoutBookingSummary | null>(null);

  const formRef = useRef<HTMLFormElement | null>(null);
  const idempotencyRef = useRef<string>("");

  const isSandboxUi = process.env.NEXT_PUBLIC_PAYMENT_SANDBOX !== "false";

  const lines = liveEvent.tiers.map((t) => ({ t, q: qty[t.id] ?? 0 }));
  const count = lines.reduce((n, l) => n + l.q, 0);
  const total = lines.reduce((n, l) => n + l.q * l.t.priceMinor, 0);

  async function refreshLiveState() {
    try {
      const fresh = await fetchEvent(liveEvent.slug);
      if (fresh) setLiveEvent(fresh);
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    void refreshLiveState();
    const timer = setInterval(() => {
      void refreshLiveState();
    }, 15000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveEvent.slug]);

  // Countdown timer for active 10-minute atomic backend hold
  useEffect(() => {
    if (!activeHold) {
      setHoldRemainingMs(0);
      return;
    }
    const update = () => {
      const remaining = new Date(activeHold.expiresAt).getTime() - Date.now();
      if (remaining <= 0) {
        setActiveHold(null);
        setHoldRemainingMs(0);
        setServerError("Your 10-minute ticket reservation expired. Please reserve tickets again.");
        void refreshLiveState();
      } else {
        setHoldRemainingMs(remaining);
      }
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHold]);

  function change(id: string, delta: number, max: number) {
    if (activeHold) return; // Lock quantities while an active hold is in place
    setBookingResult(null);
    setServerError("");
    idempotencyRef.current = "";
    const nextQty = {
      ...qty,
      [id]: Math.min(max, Math.max(0, (qty[id] ?? 0) + delta)),
    };
    setQty(nextQty);
  }

  async function handleReserveTickets() {
    setServerError("");
    const items = lines.filter((l) => l.q > 0).map((l) => ({ tierId: l.t.id, quantity: l.q }));
    if (items.length === 0) {
      setErrors({ tickets: "Select at least one ticket first." });
      return;
    }
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.tickets;
      return copy;
    });

    setReserving(true);
    try {
      const res = await createTicketHolds(items);
      setActiveHold({
        ids: res.holds.map((h) => h.id),
        expiresAt: res.expiresAt,
        items,
      });
      await refreshLiveState();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not reserve tickets.");
      await refreshLiveState();
    } finally {
      setReserving(false);
    }
  }

  async function handleReceiptUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setServerError("");
    setReceiptFile(file);
    setUploadingReceipt(true);
    try {
      const uploaded = await uploadMediaFile(file, "receipts");
      setReceiptUrl(uploaded.url);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to upload bank receipt.");
      setReceiptUrl("");
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function runCheckout(cardSandboxOutcome?: "SUCCESS" | "FAILED" | "GATEWAY") {
    if (!formRef.current) return;
    setServerError("");

    const data = Object.fromEntries(new FormData(formRef.current)) as Record<string, string>;
    const parsed = guestSchema.safeParse(data);
    const next = parsed.success ? {} : fieldErrors(parsed.error);
    if (count === 0) next.tickets = "Select at least one ticket.";
    if (method === "BANK_TRANSFER" && !receiptUrl) {
      next.receipt = "Please upload your bank transfer receipt first.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !parsed.success) return;

    const items = activeHold
      ? activeHold.items
      : lines.filter((l) => l.q > 0).map((l) => ({ tierId: l.t.id, quantity: l.q }));

    if (!idempotencyRef.current) {
      idempotencyRef.current = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/events/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyRef.current,
          eventId: liveEvent.id,
          eventSlug: liveEvent.slug,
          buyerName: parsed.data.name,
          buyerEmail: parsed.data.email,
          buyerPhone: parsed.data.whatsapp,
          paymentMethod: method,
          cardSandboxOutcome,
          clientOrigin: typeof window !== "undefined" ? window.location.origin : undefined,
          items,
          holdIds: activeHold?.ids,
          receiptUrl: method === "BANK_TRANSFER" ? receiptUrl : undefined,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        code?: string;
        error?: string;
        message?: string;
        booking?: CheckoutBookingSummary;
        paymentSession?: {
          gateway: {
            provider: "PAYHERE" | "WEBXPAY" | "GENERIC";
            actionUrl: string;
            method: "POST" | "GET";
            fields: Record<string, string>;
          };
        } | null;
        event?: EventItem & { id?: string };
      };

      if (!res.ok || !payload.ok) {
        if (res.status === 409) {
          setActiveHold(null);
          await refreshLiveState();
        }
        if (payload.code === "PAYMENT_FAILED") {
          idempotencyRef.current = "";
        }
        setServerError(payload.error || payload.message || "Could not complete ticket booking.");
        return;
      }

      if (cardSandboxOutcome === "GATEWAY" && payload.paymentSession?.gateway) {
        // Redirect browser directly to the PayHere Sandbox Payment Portal
        submitGatewayForm(payload.paymentSession.gateway);
        return;
      }

      if (payload.event) setLiveEvent(payload.event);
      if (payload.booking) setBookingResult(payload.booking);
      setActiveHold(null);
      setQty({});
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Network error during checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  if (bookingResult) {
    const isCard = bookingResult.paymentMethod === "CARD_SANDBOX";
    const viewerHref = `/tickets/${encodeURIComponent(bookingResult.reference)}?email=${encodeURIComponent(bookingResult.buyerEmail)}`;
    return (
      <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
        <div className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-800">
          {bookingResult.status === "CONFIRMED"
            ? "Booking Confirmed"
            : isCard
              ? "Payment Received · Pending Verification"
              : "Booking Received · Pending Bank Verification"}
        </div>
        <h2 className="font-display text-2xl text-forest">
          {isCard ? "Card payment received!" : "Bank transfer booking received!"}
        </h2>
        <p className="text-sm text-forest/80">
          Booking Reference: <span className="font-mono font-semibold">{bookingResult.reference}</span>
        </p>
        <p className="text-sm text-muted">
          {isCard ? (
            <>
              We have received your payment of <strong>{formatLkr(bookingResult.totalMinor)}</strong>. Your booking is
              recorded in our system and you can track its confirmation and QR tickets at any time using your booking
              reference and email (<strong>{bookingResult.buyerEmail}</strong>).
            </>
          ) : (
            <>
              Your booking and uploaded bank receipt have been recorded (confirmation email sent to{" "}
              <strong>{bookingResult.buyerEmail}</strong>). Please note this booking is{" "}
              <strong>NOT YET CONFIRMED</strong> until our team verifies your bank transfer.
            </>
          )}
        </p>

        {bookingResult.receiptUrl && (
          <div className="rounded-lg border border-line bg-white p-3 text-xs">
            <span className="font-medium text-forest">Uploaded Bank Receipt: </span>
            <a
              href={bookingResult.receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="break-all text-sky-700 underline"
            >
              {bookingResult.receiptUrl}
            </a>
          </div>
        )}

        <ul className="divide-y divide-line rounded-xl border border-line bg-white px-4">
          {bookingResult.lines.map((l) => (
            <li key={l.tierId} className="flex items-center justify-between py-2.5 text-sm">
              <span>
                {l.tierName} × {l.qty}
              </span>
              <span className="font-medium text-forest">{formatLkr(l.lineTotalMinor)}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={viewerHref}
            className="inline-flex items-center justify-center rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white hover:bg-forest/90"
          >
            View My Booking &amp; QR Tickets
          </Link>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setBookingResult(null);
              setReceiptFile(null);
              setReceiptUrl("");
              idempotencyRef.current = "";
            }}
          >
            Book another ticket
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        if (method === "BANK_TRANSFER") {
          void runCheckout();
        } else {
          void runCheckout("GATEWAY");
        }
      }}
      noValidate
      className="space-y-6 rounded-2xl border border-line bg-white p-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl text-forest">Select tickets</h2>
          <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium text-muted">
            Live availability · 10-min atomic hold
          </span>
        </div>

        <ul className="mt-4 divide-y divide-line border-y border-line">
          {liveEvent.tiers.map((t) => {
            const max = Math.min(t.available, t.perOrderMax);
            const val = qty[t.id] ?? 0;
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium text-forest">{t.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span>{formatLkr(t.priceMinor)}</span>
                    <span>·</span>
                    <span
                      className={
                        t.available === 0
                          ? "font-semibold text-red-600"
                          : t.available <= 5
                            ? "font-semibold text-amber-700"
                            : "font-medium text-emerald-700"
                      }
                    >
                      {t.available === 0 ? "Sold out" : `${t.available} remaining`}
                    </span>
                    <span>· Max {t.perOrderMax}/order</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${t.name}`}
                    disabled={val <= 0 || Boolean(activeHold)}
                    onClick={() => change(t.id, -1, max)}
                    className="h-9 w-9 rounded border border-line text-lg disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-medium">{val}</span>
                  <button
                    type="button"
                    aria-label={`Increase ${t.name}`}
                    disabled={val >= max || Boolean(activeHold)}
                    onClick={() => change(t.id, 1, max)}
                    className="h-9 w-9 rounded border border-line text-lg disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {errors.tickets && <p className="mt-2 text-xs text-red-600">{errors.tickets}</p>}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          {activeHold ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
              <span className="font-medium">
                Tickets reserved for {formatCountdown(holdRemainingMs)} ({count} selected)
              </span>
              <span className="text-[11px] text-emerald-700">
                Complete checkout before the timer expires.
              </span>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={reserving || count === 0}
                onClick={() => void handleReserveTickets()}
                className="rounded-lg border border-forest/30 bg-paper px-3 py-1.5 font-medium text-forest transition-colors hover:bg-forest hover:text-white disabled:opacity-40"
              >
                {reserving ? "Reserving..." : `Reserve tickets (${count}) for 10 min`}
              </button>
              <span className="text-muted">
                Reserving locks your selected tickets atomically for 10 minutes.
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-baseline justify-between border-b border-line pb-4">
        <span className="text-sm text-muted">Total ({count} tickets)</span>
        <span className="font-display text-2xl text-forest">{formatLkr(total)}</span>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-xs font-medium uppercase tracking-widest text-muted">
          Your details (for email &amp; WhatsApp ticket delivery)
        </legend>
        <TextField label="Full name" name="name" required error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Email" name="email" type="email" required error={errors.email} />
          <TextField
            label="WhatsApp / Mobile"
            name="whatsapp"
            type="tel"
            required
            placeholder="0771234567"
            error={errors.whatsapp}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-xs font-medium uppercase tracking-widest text-muted">
          Payment method
        </legend>
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 hover:border-forest/50">
          <input
            type="radio"
            name="method"
            checked={method === "CARD_SANDBOX"}
            onChange={() => {
              setServerError("");
              setCardNoticeOpen(true);
            }}
            onClick={() => setCardNoticeOpen(true)}
            className="mt-1"
          />
          <div>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-forest">
              Card Payment (Visa / Mastercard)
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                Maintenance
              </span>
            </span>
            <p className="text-xs text-muted">
              Temporarily paused for maintenance — click to view bank transfer &amp; support options.
            </p>
          </div>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 hover:border-forest/50">
          <input
            type="radio"
            name="method"
            checked={method === "BANK_TRANSFER"}
            onChange={() => {
              setMethod("BANK_TRANSFER");
              setServerError("");
            }}
            className="mt-1"
          />
          <div>
            <span className="text-sm font-medium text-forest">
              Bank Transfer (Upload Bank Receipt)
            </span>
            <p className="text-xs text-muted">
              Upload your bank slip/receipt. You will receive an email with your booking reference confirming
              your booking is received (pending admin verification).
            </p>
          </div>
        </label>

        {method === "BANK_TRANSFER" && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs">
            <p className="font-semibold text-forest">Bank Transfer Details (PRINT X ADS.LK)</p>
            <p className="text-muted">
              Transfer the exact total <strong>{formatLkr(total)}</strong> and upload your bank receipt image or PDF below:
            </p>
            <div>
              <label className="mb-1 block font-medium text-forest">Upload Bank Receipt *</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleReceiptUpload}
                className="block w-full text-xs text-forest file:mr-3 file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-forest/90"
              />
              {uploadingReceipt && <p className="mt-1 text-sky-700">Uploading receipt to secure storage...</p>}
              {receiptUrl && (
                <p className="mt-1 font-medium text-emerald-700">
                  Receipt uploaded{receiptFile ? ` (${receiptFile.name})` : ""}:{" "}
                  <a href={receiptUrl} target="_blank" rel="noreferrer" className="break-all underline">
                    View receipt
                  </a>
                </p>
              )}
              {errors.receipt && <p className="mt-1 text-red-600">{errors.receipt}</p>}
            </div>
          </div>
        )}
      </fieldset>

      {serverError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      {method === "CARD_SANDBOX" ? (
        <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <Button
            type="button"
            disabled={submitting || count === 0}
            onClick={() => setCardNoticeOpen(true)}
            className="w-full justify-center"
          >
            {`Pay with Card · ${formatLkr(total)}`}
          </Button>
          {isSandboxUi && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/70 pt-2 text-xs text-sky-900">
              <span className="text-[11px] text-sky-800">Or simulate locally without leaving site:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={submitting || count === 0}
                  onClick={() => void runCheckout("SUCCESS")}
                  className="rounded border border-sky-300 bg-white px-2.5 py-1 text-xs font-medium text-sky-900 hover:bg-sky-100 disabled:opacity-40"
                >
                  Simulate Success
                </button>
                <button
                  type="button"
                  disabled={submitting || count === 0}
                  onClick={() => void runCheckout("FAILED")}
                  className="rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
                >
                  Simulate Failure
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <Button
          type="submit"
          disabled={submitting || uploadingReceipt || count === 0}
          className="w-full justify-center"
        >
          {submitting
            ? "Submitting booking..."
            : `Submit Bank Transfer Booking · ${formatLkr(total)}`}
        </Button>
      )}
      <CardPaymentNoticeModal
        open={cardNoticeOpen}
        onClose={() => setCardNoticeOpen(false)}
        onSwitchToBankTransfer={() => setMethod("BANK_TRANSFER")}
      />
    </form>
  );
}
