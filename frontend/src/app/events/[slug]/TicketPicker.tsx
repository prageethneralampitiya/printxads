"use client";
import { useEffect, useRef, useState } from "react";
import type { EventItem } from "@/data/events";
import type { EventBooking } from "@/lib/events-r2";
import { formatLkr } from "@/lib/format";
import { uploadMediaFile } from "@/lib/storage-client";
import { fieldErrors, guestSchema } from "@/lib/validation";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Field";

type CartInterestMap = Record<string, { customers: number; tickets: number }>;

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "px_ticket_cart_session";
  let sid = window.sessionStorage.getItem(key);
  if (!sid) {
    sid = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    window.sessionStorage.setItem(key, sid);
  }
  return sid;
}

export function TicketPicker({ event: initialEvent }: { event: EventItem & { id?: string } }) {
  const [liveEvent, setLiveEvent] = useState<EventItem>(initialEvent);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [cartInterest, setCartInterest] = useState<CartInterestMap>({});
  const [addedToCart, setAddedToCart] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<"CARD_SANDBOX" | "BANK_TRANSFER">("CARD_SANDBOX");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [bookingResult, setBookingResult] = useState<EventBooking | null>(null);

  const formRef = useRef<HTMLFormElement | null>(null);
  const idempotencyRef = useRef<string>("");

  const lines = liveEvent.tiers.map((t) => ({ t, q: qty[t.id] ?? 0 }));
  const count = lines.reduce((n, l) => n + l.q, 0);
  const total = lines.reduce((n, l) => n + l.q * l.t.priceMinor, 0);

  async function refreshLiveState() {
    const sessionId = getOrCreateSessionId();
    try {
      const [evRes, intRes] = await Promise.all([
        fetch("/api/events/store", { cache: "no-store" }),
        fetch(
          `/api/events/cart-interest?slug=${encodeURIComponent(liveEvent.slug)}&sessionId=${encodeURIComponent(sessionId)}`,
          { cache: "no-store" },
        ),
      ]);
      if (evRes.ok) {
        const data = (await evRes.json()) as { events?: EventItem[] };
        const found = data.events?.find((e) => e.slug === liveEvent.slug);
        if (found) setLiveEvent(found);
      }
      if (intRes.ok) {
        const data = (await intRes.json()) as { interest?: CartInterestMap };
        if (data.interest) setCartInterest(data.interest);
      }
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    void refreshLiveState();
    const timer = setInterval(() => {
      void refreshLiveState();
    }, 12000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveEvent.slug]);

  async function syncCartInterest(nextQty: Record<string, number>) {
    const sessionId = getOrCreateSessionId();
    try {
      const res = await fetch("/api/events/cart-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: liveEvent.slug,
          sessionId,
          tiers: nextQty,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { interest?: CartInterestMap };
        if (data.interest) setCartInterest(data.interest);
      }
    } catch {
      // non-blocking
    }
  }

  function change(id: string, delta: number, max: number) {
    setBookingResult(null);
    setServerError("");
    idempotencyRef.current = "";
    const nextQty = {
      ...qty,
      [id]: Math.min(max, Math.max(0, (qty[id] ?? 0) + delta)),
    };
    setQty(nextQty);
    void syncCartInterest(nextQty);
  }

  function handleAddToCart() {
    setServerError("");
    if (count === 0) {
      setErrors({ tickets: "Select at least one ticket first." });
      return;
    }
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.tickets;
      return copy;
    });
    setAddedToCart(true);
    void syncCartInterest(qty);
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

  async function runCheckout(cardSandboxOutcome?: "SUCCESS" | "FAILED") {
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
          eventSlug: liveEvent.slug,
          buyerName: parsed.data.name,
          buyerEmail: parsed.data.email,
          buyerPhone: parsed.data.whatsapp,
          paymentMethod: method,
          cardSandboxOutcome,
          quantities: qty,
          receiptUrl: method === "BANK_TRANSFER" ? receiptUrl : undefined,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        code?: string;
        error?: string;
        message?: string;
        booking?: EventBooking;
        event?: EventItem;
      };

      if (!res.ok || !payload.ok) {
        if (res.status === 409) {
          // Last-ticket race conflict: refresh live inventory immediately
          await refreshLiveState();
        }
        if (payload.code === "PAYMENT_FAILED") {
          idempotencyRef.current = "";
        }
        setServerError(payload.error || payload.message || "Could not complete ticket booking.");
        return;
      }

      if (payload.event) setLiveEvent(payload.event);
      if (payload.booking) setBookingResult(payload.booking);
      setQty({});
      setAddedToCart(false);
      void syncCartInterest({});
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Network error during checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  if (bookingResult) {
    const isCard = bookingResult.paymentMethod === "CARD_SANDBOX";
    return (
      <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
        <div className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-800">
          {isCard ? "Money Received · Under Verification" : "Booking Received · Not Yet Confirmed"}
        </div>
        <h2 className="font-display text-2xl text-forest">
          {isCard ? "Card payment received!" : "Bank transfer booking received!"}
        </h2>
        <p className="text-sm text-forest/80">
          Booking Reference: <span className="font-mono font-semibold">{bookingResult.id}</span>
        </p>
        <p className="text-sm text-muted">
          {isCard ? (
            <>
              We have received your payment of <strong>{formatLkr(bookingResult.totalMinor)}</strong>. After our
              checking process, we will inform you at <strong>{bookingResult.buyerEmail}</strong> and send your
              confirmed Unique Ticket ID(s) via email &amp; WhatsApp.
            </>
          ) : (
            <>
              Your booking and uploaded bank receipt have been received (confirmation email sent to{" "}
              <strong>{bookingResult.buyerEmail}</strong> with your receipt URL). Please note this is{" "}
              <strong>only a receipt of your booking request and is NOT YET CONFIRMED</strong> until our admin
              verifies your bank transfer.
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
          void runCheckout("SUCCESS");
        }
      }}
      noValidate
      className="space-y-6 rounded-2xl border border-line bg-white p-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl text-forest">Select tickets</h2>
          <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium text-muted">
            Live remaining · reduced only after payment
          </span>
        </div>

        <ul className="mt-4 divide-y divide-line border-y border-line">
          {liveEvent.tiers.map((t) => {
            const max = Math.min(t.available, t.perOrderMax);
            const val = qty[t.id] ?? 0;
            const interest = cartInterest[t.id];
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
                    {interest && interest.customers > 0 && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                        {interest.customers} other {interest.customers === 1 ? "customer has" : "customers have"}{" "}
                        {interest.tickets} in cart
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${t.name}`}
                    disabled={val <= 0}
                    onClick={() => change(t.id, -1, max)}
                    className="h-9 w-9 rounded border border-line text-lg disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-medium">{val}</span>
                  <button
                    type="button"
                    aria-label={`Increase ${t.name}`}
                    disabled={val >= max}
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
          <button
            type="button"
            onClick={handleAddToCart}
            className="rounded-lg border border-forest/30 bg-paper px-3 py-1.5 font-medium text-forest hover:bg-forest hover:text-white transition-colors"
          >
            {addedToCart ? `In your cart (${count} selected)` : `Add to cart (${count})`}
          </button>
          <span className="text-muted">
            Adding to cart notifies other buyers without locking remaining tickets.
          </span>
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
              setMethod("CARD_SANDBOX");
              setServerError("");
            }}
            className="mt-1"
          />
          <div>
            <span className="text-sm font-medium text-forest">
              Card Payment (Visa / Mastercard — Sandbox Test Mode)
            </span>
            <p className="text-xs text-muted">
              Test completed vs failed card payment using the two sandbox buttons below.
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
              Upload your bank slip/receipt. You will receive an email with your receipt URL confirming
              your booking is received (pending admin confirmation).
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
              <label className="block font-medium text-forest mb-1">Upload Bank Receipt *</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleReceiptUpload}
                className="block w-full text-xs text-forest file:mr-3 file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-forest/90"
              />
              {uploadingReceipt && <p className="mt-1 text-sky-700">Uploading receipt to secure storage...</p>}
              {receiptUrl && (
                <p className="mt-1 text-emerald-700 font-medium">
                  Receipt uploaded{receiptFile ? ` (${receiptFile.name})` : ""}:{" "}
                  <a href={receiptUrl} target="_blank" rel="noreferrer" className="underline break-all">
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
        <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-900">
            Card Payment Sandbox (Test Website Flow)
          </p>
          <p className="text-xs text-sky-800">
            Choose an outcome to test: <strong>Payment Complete</strong> deducts remaining tickets atomically and
            sends a confirmation email; <strong>Payment Not Complete</strong> aborts without deducting tickets.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 pt-1">
            <Button
              type="button"
              disabled={submitting || count === 0}
              onClick={() => void runCheckout("SUCCESS")}
              className="w-full justify-center"
            >
              {submitting ? "Processing..." : "Payment Complete"}
            </Button>
            <button
              type="button"
              disabled={submitting || count === 0}
              onClick={() => void runCheckout("FAILED")}
              className="w-full rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
            >
              Payment Not Complete
            </button>
          </div>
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
    </form>
  );
}
