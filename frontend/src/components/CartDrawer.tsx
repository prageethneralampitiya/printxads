"use client";

import { useState } from "react";
import Link from "next/link";
import { CardPaymentNoticeModal } from "@/components/CardPaymentNoticeModal";
import { createPrintOrder } from "@/lib/api";
import { clearCart, removeFromCart, saveLocalOrder, useCart } from "@/lib/cart";
import { notifyPaymentReceipt, notifyPrintOrderStatus } from "@/lib/email-client";
import { formatLkr } from "@/lib/format";
import { fieldErrors, guestSchema } from "@/lib/validation";

const DELIVERY_FEE_MINOR = 45000; // LKR 450.00

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, subtotalMinor } = useCart();
  const [deliveryMethod, setDeliveryMethod] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "BANK_TRANSFER" | "CASH">("BANK_TRANSFER");
  const [cardNoticeOpen, setCardNoticeOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{
    references: string[];
    totalMinor: number;
    email: string;
  } | null>(null);

  if (!open) return null;

  const shippingMinor = items.length > 0 && deliveryMethod === "DELIVERY" ? DELIVERY_FEE_MINOR : 0;
  const grandTotalMinor = subtotalMinor + shippingMinor;

  async function handleCheckout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (items.length === 0) return;
    if (paymentMethod === "CARD") {
      setCardNoticeOpen(true);
      return;
    }

    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = guestSchema.safeParse(form);
    const nextErrors = parsed.success ? {} : fieldErrors(parsed.error);
    if (deliveryMethod === "DELIVERY" && !address.trim()) {
      nextErrors.address = "Enter your delivery address.";
    }
    setErrors(nextErrors);
    if (!parsed.success || Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const refs: string[] = [];

    try {
      for (const item of items) {
        let ref = `PX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        let status = item.proofRequired ? "AWAITING_PROOF_APPROVAL" : "READY_TO_PRINT";
        let total = item.totalMinor;

        try {
          const res = await createPrintOrder({
            productSlug: item.productSlug,
            sizeId: item.sizeId,
            materialId: item.materialId,
            finishId: item.finishId,
            quantity: item.quantity,
            customerName: parsed.data.name,
            customerEmail: parsed.data.email,
            customerPhone: parsed.data.whatsapp,
            artworkName: item.artworkName,
          });
          ref = res.reference;
          status = res.status;
          total = res.totalMinor;
        } catch {
          // Offline preview fallback
        }

        saveLocalOrder({
          reference: ref,
          email: parsed.data.email,
          status,
          productName: `${item.productName} (${item.sizeLabel}, ${item.materialLabel})`,
          quantity: item.quantity,
          totalMinor: total,
          proofRequired: item.proofRequired,
          approvedAt: null,
          deliveryMethod,
          paymentMethod,
          createdAt: new Date().toISOString(),
        });
        void notifyPrintOrderStatus({
          toEmail: parsed.data.email,
          customerName: parsed.data.name,
          reference: ref,
          productName: `${item.productName} (${item.sizeLabel})`,
          quantity: item.quantity,
          status,
          totalLkr: formatLkr(total),
          trackUrl: `${window.location.origin}/track`,
        });
        refs.push(ref);
      }

      void notifyPaymentReceipt({
        toEmail: parsed.data.email,
        customerName: parsed.data.name,
        reference: refs.join(", "),
        itemSummary: `${items.length} Print Shop item(s)`,
        paymentMethod,
        amountLkr: formatLkr(grandTotalMinor),
      });

      clearCart();
      setReceipt({ references: refs, totalMinor: grandTotalMinor, email: parsed.data.email });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Print Shop Cart">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#141418] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#a799ff]">Print Shop Cart</p>
            <h2 className="font-display text-xl font-bold text-white">
              {receipt ? "Order Confirmed" : `Your Cart (${items.length})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              onClose();
            }}
            className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/75 hover:bg-white/10 hover:text-white"
          >
            Close ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {receipt ? (
            <div className="space-y-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                ✓ Print Order Placed
              </div>
              <p className="text-sm text-white/85">
                Your order has been queued. Use any reference below on the Track Order page to view status or approve your print proof:
              </p>
              <ul className="space-y-2">
                {receipt.references.map((ref) => (
                  <li key={ref} className="rounded-lg border border-white/10 bg-black/30 px-4 py-2.5 font-mono text-sm font-bold text-[#a799ff]">
                    {ref}
                  </li>
                ))}
              </ul>
              <p className="text-sm font-semibold text-white">
                Grand Total: {formatLkr(receipt.totalMinor)}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/track"
                  onClick={() => {
                    setReceipt(null);
                    onClose();
                  }}
                  className="rounded-full bg-[#5b46f6] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#4f3df5]"
                >
                  Track Order →
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setReceipt(null);
                    onClose();
                  }}
                  className="rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <p className="font-display text-xl text-white">Your print cart is empty</p>
              <p className="mt-2 max-w-xs text-sm text-white/60">
                Configure any print product and click &ldquo;Add to Cart&rdquo; to check out.
              </p>
              <Link
                href="/print"
                onClick={onClose}
                className="mt-5 rounded-full bg-[#5b46f6] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#4f3df5]"
              >
                Browse Print Products
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Items List */}
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-white">{item.productName}</h3>
                        <p className="mt-1 text-xs text-white/65">
                          {item.sizeLabel} · {item.materialLabel} · {item.finishLabel}
                        </p>
                        <p className="mt-1 text-xs text-white/55">
                          Qty: {item.quantity.toLocaleString("en-LK")} · Artwork: {item.artworkName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-xs text-rose-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-sm">
                      <span className="text-white/60">Item total</span>
                      <span className="font-semibold text-white">{formatLkr(item.totalMinor)}</span>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Checkout Form */}
              <form id="cart-checkout-form" onSubmit={handleCheckout} noValidate className="space-y-4 border-t border-white/10 pt-5">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-white/70">
                    Delivery / Pickup
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("DELIVERY")}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                        deliveryMethod === "DELIVERY"
                          ? "border-[#5b46f6] bg-[#5b46f6]/20 text-white"
                          : "border-white/15 bg-white/5 text-white/70"
                      }`}
                    >
                      <div className="font-semibold">Islandwide Courier</div>
                      <div className="text-[11px] opacity-75">+ {formatLkr(DELIVERY_FEE_MINOR)}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("PICKUP")}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                        deliveryMethod === "PICKUP"
                          ? "border-[#5b46f6] bg-[#5b46f6]/20 text-white"
                          : "border-white/15 bg-white/5 text-white/70"
                      }`}
                    >
                      <div className="font-semibold">Colombo Pickup</div>
                      <div className="text-[11px] opacity-75">Free</div>
                    </button>
                  </div>
                </div>

                {deliveryMethod === "DELIVERY" && (
                  <div>
                    <label htmlFor="cart-address" className="block text-xs font-medium text-white/80">
                      Delivery Address
                    </label>
                    <input
                      id="cart-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="No. 42, Galle Road, Colombo 03"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
                    />
                    {errors.address && <p className="mt-1 text-xs text-rose-400">{errors.address}</p>}
                  </div>
                )}

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-white/70">
                    Payment Method
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        ["CARD", "Card / PayHere"],
                        ["BANK_TRANSFER", "Bank Transfer"],
                        ["CASH", "Cash"],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          if (val === "CARD") {
                            setCardNoticeOpen(true);
                            return;
                          }
                          setPaymentMethod(val);
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                          paymentMethod === val
                            ? "border-[#5b46f6] bg-[#5b46f6]/20 text-white"
                            : "border-white/15 bg-white/5 text-white/70 hover:border-white/30"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 border-t border-white/10 pt-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-white/70">Guest Contact</p>
                  <div>
                    <input
                      name="name"
                      placeholder="Full name"
                      className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
                    />
                    {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name}</p>}
                  </div>
                  <div>
                    <input
                      name="email"
                      type="email"
                      placeholder="Email address"
                      className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-400">{errors.email}</p>}
                  </div>
                  <div>
                    <input
                      name="whatsapp"
                      type="tel"
                      placeholder="WhatsApp (+94 77 123 4567)"
                      className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
                    />
                    {errors.whatsapp && <p className="mt-1 text-xs text-rose-400">{errors.whatsapp}</p>}
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer Summary */}
        {!receipt && items.length > 0 && (
          <div className="border-t border-white/10 bg-[#101014] px-6 py-4 space-y-3">
            <div className="flex justify-between text-xs text-white/65">
              <span>Subtotal</span>
              <span>{formatLkr(subtotalMinor)}</span>
            </div>
            <div className="flex justify-between text-xs text-white/65">
              <span>Delivery</span>
              <span>{shippingMinor > 0 ? formatLkr(shippingMinor) : "Free"}</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
              <span>Total</span>
              <span>{formatLkr(grandTotalMinor)}</span>
            </div>
            <button
              type="submit"
              form="cart-checkout-form"
              disabled={submitting}
              className="w-full rounded-full bg-[#5b46f6] py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-[#4f3df5] disabled:opacity-50"
            >
              {submitting ? "Placing Print Order…" : "Complete Print Order"}
            </button>
          </div>
        )}
      </div>
      <CardPaymentNoticeModal
        open={cardNoticeOpen}
        onClose={() => setCardNoticeOpen(false)}
        onSwitchToBankTransfer={() => setPaymentMethod("BANK_TRANSFER")}
      />
    </div>
  );
}
