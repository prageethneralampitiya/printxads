"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CustomProduct } from "@/lib/products-store";
import { createPrintOrder } from "@/lib/api";
import { addToCart, saveLocalOrder } from "@/lib/cart";
import { useHomeConfig } from "@/lib/home-config";
import { UI_COPY, useLang } from "@/lib/i18n";
import { estimate, nextDiscountTier } from "@/lib/pricing";
import { notifyPrintOrderStatus } from "@/lib/email-client";
import { formatLkr } from "@/lib/format";
import { fieldErrors, guestSchema } from "@/lib/validation";
import { Placeholder } from "@/components/Placeholder";

const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED = ["application/pdf", "image/png", "image/jpeg", "image/tiff", "image/webp", "image/svg+xml"];

export function Configurator({ product }: { product: CustomProduct }) {
  const { shop } = useHomeConfig();
  const [lang] = useLang();
  const tr = UI_COPY[lang].printShop;
  const waNumber = shop.whatsappNumber.replace(/[^0-9]/g, "") || "94000000000";
  const colors = useMemo(() => product.colors ?? [], [product.colors]);
  const sides = useMemo(() => product.sides ?? [], [product.sides]);
  const [sizeId, setSizeId] = useState(product.sizes[0]!.id);
  const [colorId, setColorId] = useState(colors[0]?.id ?? "");
  const [sideId, setSideId] = useState(sides[0]?.id ?? "");
  const [materialId, setMaterialId] = useState(product.materials[0]!.id);
  const [finishId, setFinishId] = useState(product.finishes[0]!.id);
  const [quantity, setQuantity] = useState(product.quantities[0] ?? product.minQty);
  const [qtyRaw, setQtyRaw] = useState(String(product.quantities[0] ?? product.minQty));
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Keep selected variations valid when custom product data loads or updates from localStorage
  useEffect(() => {
    if (!product.sizes.some((s) => s.id === sizeId)) {
      setSizeId(product.sizes[0]!.id);
    }
    if (colors.length > 0 && !colors.some((c) => c.id === colorId)) {
      setColorId(colors[0]!.id);
    } else if (colors.length === 0 && colorId !== "") {
      setColorId("");
    }
    if (sides.length > 0 && !sides.some((sd) => sd.id === sideId)) {
      setSideId(sides[0]!.id);
    } else if (sides.length === 0 && sideId !== "") {
      setSideId("");
    }
    if (!product.materials.some((m) => m.id === materialId)) {
      setMaterialId(product.materials[0]!.id);
    }
    if (!product.finishes.some((f) => f.id === finishId)) {
      setFinishId(product.finishes[0]!.id);
    }
    if (quantity < product.minQty) {
      const nextQ = product.quantities[0] ?? product.minQty;
      setQuantity(nextQ);
      setQtyRaw(String(nextQ));
    }
  }, [product, colors, sides, sizeId, colorId, sideId, materialId, finishId, quantity]);

  function applyQuantity(q: number) {
    const clamped = Math.max(product.minQty, Math.min(1_000_000, Math.floor(q)));
    setQuantity(clamped);
    setQtyRaw(String(clamped));
  }

  const nextTier = useMemo(() => nextDiscountTier(product, quantity), [product, quantity]);

  const galleryImages = useMemo(() => {
    const raw = [
      ...(product.customImage ? [product.customImage] : []),
      ...(product.images ?? []),
    ].filter(Boolean);
    const unique = Array.from(new Set(raw));
    return unique.length > 0 ? unique : [`/temp/${product.slug}.svg`];
  }, [product.customImage, product.images, product.slug]);

  const [file, setFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const activePreviewSrc = mediaPreview || galleryImages[activeImageIdx] || galleryImages[0]!;
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [addedToast, setAddedToast] = useState(false);
  const [created, setCreated] = useState<{ reference: string; status: string; totalMinor: number } | null>(null);

  const est = useMemo(
    () =>
      estimate(product, {
        sizeId,
        colorId: colorId || undefined,
        sideId: sideId || undefined,
        materialId,
        finishId,
        quantity,
      }),
    [product, sizeId, colorId, sideId, materialId, finishId, quantity],
  );

  const sizeLabel = product.sizes.find((s) => s.id === sizeId)?.label ?? sizeId;
  const colorLabel = colors.find((c) => c.id === colorId)?.label;
  const sideLabel = sides.find((sd) => sd.id === sideId)?.label;
  const materialLabel = product.materials.find((m) => m.id === materialId)?.label ?? materialId;
  const finishLabel = product.finishes.find((f) => f.id === finishId)?.label ?? finishId;

  function onFile(f: File | undefined) {
    setFileError("");
    setFile(null);
    setMediaPreview(null);
    setCreated(null);
    if (!f) return;
    if (!ALLOWED.includes(f.type)) return setFileError("Use a PDF, PNG, JPEG, WEBP, SVG or TIFF file.");
    if (f.size > MAX_BYTES) return setFileError("File is larger than 50 MB.");
    setFile(f);
    if (f.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") setMediaPreview(reader.result);
      };
      reader.readAsDataURL(f);
    }
  }

  function handleAddToCart() {
    if (!est) return;
    addToCart({
      productSlug: product.slug,
      productName: product.name,
      sizeId,
      sizeLabel,
      materialId,
      materialLabel: colorLabel ? `${materialLabel} · ${colorLabel}` : materialLabel,
      finishId,
      finishLabel,
      quantity,
      unitMinor: est.unitMinor,
      totalMinor: est.totalMinor,
      artworkName: file ? file.name : "Send via WhatsApp after checkout",
      proofRequired: product.proofRequired,
    });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 3500);
  }

  function buildWhatsAppUrl(): string {
    const lines = [
      `Hello Print X! I would like to order:`,
      `*Product:* ${product.name}`,
      `*Size:* ${sizeLabel}`,
      ...(colorLabel ? [`*Color:* ${colorLabel}`] : []),
      ...(sideLabel ? [`*Printing Sides:* ${sideLabel}`] : []),
      `*Material:* ${materialLabel}`,
      `*Finish:* ${finishLabel}`,
      `*Quantity:* ${quantity.toLocaleString("en-LK")}`,
      `*Estimated Total:* ${est ? formatLkr(est.totalMinor) : "N/A"}`,
      `*Imported Media:* ${file ? file.name : "Will attach here on WhatsApp"}`,
    ];
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = guestSchema.safeParse(data);
    const next = parsed.success ? {} : fieldErrors(parsed.error);
    if (!file) setFileError("Import your media / artwork file first (or use Order via WhatsApp).");
    setErrors(next);
    if (!est || !file || !parsed.success) return;

    setSubmitting(true);
    try {
      let res: { reference: string; status: string; totalMinor: number };
      try {
        res = await createPrintOrder({
          productSlug: product.slug,
          sizeId,
          materialId,
          finishId,
          quantity,
          customerName: parsed.data.name,
          customerEmail: parsed.data.email,
          customerPhone: parsed.data.whatsapp,
          artworkName: file.name,
        });
      } catch {
        res = {
          reference: `PX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          status: product.proofRequired ? "AWAITING_PROOF_APPROVAL" : "READY_TO_PRINT",
          totalMinor: est.totalMinor,
        };
      }
      saveLocalOrder({
        reference: res.reference,
        email: parsed.data.email,
        status: res.status,
        productName: colorLabel ? `${product.name} (${colorLabel})` : product.name,
        quantity,
        totalMinor: res.totalMinor,
        proofRequired: product.proofRequired,
        approvedAt: null,
        deliveryMethod: "DELIVERY",
        paymentMethod: "CARD",
        createdAt: new Date().toISOString(),
      });
      void notifyPrintOrderStatus({
        toEmail: parsed.data.email,
        customerName: parsed.data.name,
        reference: res.reference,
        productName: colorLabel ? `${product.name} (${colorLabel})` : product.name,
        quantity,
        status: res.status,
        totalLkr: formatLkr(res.totalMinor),
        trackUrl: `${window.location.origin}/track`,
      });
      setCreated(res);
    } finally {
      setSubmitting(false);
    }
  }

  const selectClass =
    "mt-2 block w-full rounded-lg border border-white/15 bg-[#1a1a22] px-3.5 py-2.5 text-sm text-white focus:border-[#5b46f6] focus:outline-none";

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <form className="glass-panel space-y-5 rounded-2xl p-6 md:p-8" onSubmit={submit} noValidate>
        {/* Size Variations */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
            {tr.sizeVariation}
          </label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {product.sizes.map((o) => {
              const active = o.id === sizeId;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSizeId(o.id)}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition ${
                    active
                      ? "border-[#5b46f6] bg-[#5b46f6]/20 text-white shadow-[0_0_16px_rgba(91,70,246,0.25)]"
                      : "border-white/15 bg-black/25 text-white/75 hover:border-white/30 hover:text-white"
                  }`}
                >
                  <span className="font-semibold">{o.label}</span>
                  <span className="font-mono text-[11px] text-[#a799ff]">
                    {o.priceMinor != null && o.priceMinor > 0
                      ? formatLkr(o.priceMinor)
                      : o.addPerUnitMinor != null && o.addPerUnitMinor > 0
                        ? `${formatLkr(product.baseUnitMinor + o.addPerUnitMinor)} (+${formatLkr(o.addPerUnitMinor)})`
                        : formatLkr(Math.round(product.baseUnitMinor * (o.factor ?? 1)))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Color Variations (if configured) */}
        {colors.length > 0 && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
              {tr.colorVariation}
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {colors.map((c) => {
                const active = c.id === colorId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorId(c.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition ${
                      active
                        ? "border-[#5b46f6] bg-[#5b46f6]/25 text-white font-semibold"
                        : "border-white/15 bg-black/25 text-white/75 hover:border-white/30"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: c.hex ?? "#5b46f6" }}
                      aria-hidden="true"
                    />
                    <span>{c.label}</span>
                    {c.priceMinor != null && c.priceMinor > 0 ? (
                      <span className="font-mono text-[10px] text-[#a799ff]">
                        {formatLkr(c.priceMinor)}
                      </span>
                    ) : (c.addPerUnitMinor ?? 0) > 0 ? (
                      <span className="font-mono text-[10px] text-[#a799ff]">
                        +{formatLkr(c.addPerUnitMinor ?? 0)}/u
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Printing Sides (if configured) */}
        {sides.length > 0 && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
              Printing Sides
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {sides.map((sd) => {
                const active = sd.id === sideId;
                return (
                  <button
                    key={sd.id}
                    type="button"
                    onClick={() => setSideId(sd.id)}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition ${
                      active
                        ? "border-[#5b46f6] bg-[#5b46f6]/20 text-white shadow-[0_0_16px_rgba(91,70,246,0.25)]"
                        : "border-white/15 bg-black/25 text-white/75 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    <span className="font-semibold">{sd.label}</span>
                    <span className="font-mono text-[11px] text-[#a799ff]">
                      {sd.priceMinor != null && sd.priceMinor > 0
                        ? formatLkr(sd.priceMinor)
                        : (sd.addPerUnitMinor ?? 0) > 0
                          ? `+${formatLkr(sd.addPerUnitMinor ?? 0)}/u`
                          : (sd.factor ?? 1) !== 1
                            ? `${sd.factor}×`
                            : "Standard"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-mat" className="block text-xs font-semibold uppercase tracking-wider text-white/75">
              Material
            </label>
            <select id="cfg-mat" value={materialId} onChange={(e) => setMaterialId(e.target.value)} className={selectClass}>
              {product.materials.map((o) => {
                const suffix =
                  o.priceMinor != null && o.priceMinor > 0
                    ? ` (${formatLkr(o.priceMinor)})`
                    : (o.addPerUnitMinor ?? 0) > 0
                      ? ` (+${formatLkr(o.addPerUnitMinor ?? 0)})`
                      : (o.factor ?? 1) !== 1
                        ? ` (${o.factor}×)`
                        : "";
                return (
                  <option key={o.id} value={o.id}>
                    {o.label}{suffix}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label htmlFor="cfg-fin" className="block text-xs font-semibold uppercase tracking-wider text-white/75">
              Finish
            </label>
            <select id="cfg-fin" value={finishId} onChange={(e) => setFinishId(e.target.value)} className={selectClass}>
              {product.finishes.map((o) => {
                const suffix =
                  o.priceMinor != null && o.priceMinor > 0
                    ? ` (${formatLkr(o.priceMinor)})`
                    : (o.addPerUnitMinor ?? 0) > 0
                      ? ` (+${formatLkr(o.addPerUnitMinor ?? 0)})`
                      : (o.factor ?? 1) !== 1
                        ? ` (${o.factor}×)`
                        : "";
                return (
                  <option key={o.id} value={o.id}>
                    {o.label}{suffix}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Custom Quantity Input + Quick Presets + Discount Hints */}
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-black/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="cfg-qty" className="block text-xs font-semibold uppercase tracking-wider text-white/75">
              Quantity (Min {product.minQty.toLocaleString("en-LK")})
            </label>
            {est && est.regularUnitMinor != null ? (
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                ✓ Bulk Rate: {formatLkr(est.unitMinor)} / unit
              </span>
            ) : est && est.discountPct > 0 ? (
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                ✓ {est.discountPct}% Bulk Discount Applied
              </span>
            ) : nextTier ? (
              <span className="font-mono text-[11px] text-[#a799ff]">
                {nextTier.unitPriceMinor != null && nextTier.unitPriceMinor > 0
                  ? `Order ${nextTier.minQty.toLocaleString("en-LK")}+ for ${formatLkr(nextTier.unitPriceMinor)}/unit`
                  : `Order ${nextTier.minQty.toLocaleString("en-LK")}+ for ${nextTier.discountPct}% off`}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center overflow-hidden rounded-lg border border-white/15 bg-[#1a1a22]">
              <button
                type="button"
                onClick={() => applyQuantity(quantity - 1)}
                disabled={quantity <= product.minQty}
                aria-label="Decrease quantity"
                className="px-3 py-2 text-sm font-bold text-white/80 hover:bg-white/10 disabled:opacity-35"
              >
                −
              </button>
              <input
                id="cfg-qty"
                type="number"
                min={product.minQty}
                max={1_000_000}
                value={qtyRaw}
                onChange={(e) => {
                  const val = e.target.value;
                  setQtyRaw(val);
                  const n = Number(val);
                  if (val.trim() !== "" && Number.isInteger(n) && n >= product.minQty && n <= 1_000_000) {
                    setQuantity(n);
                  }
                }}
                onBlur={() => {
                  const n = Number(qtyRaw);
                  if (!Number.isFinite(n) || n < product.minQty) {
                    applyQuantity(product.minQty);
                  } else {
                    applyQuantity(n);
                  }
                }}
                className="w-24 bg-transparent py-2 text-center text-sm font-bold text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => applyQuantity(quantity + 1)}
                aria-label="Increase quantity"
                className="px-3 py-2 text-sm font-bold text-white/80 hover:bg-white/10"
              >
                +
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {product.quantities.map((q) => {
                const active = q === quantity;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => applyQuantity(q)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[#5b46f6] bg-[#5b46f6]/25 text-white"
                        : "border-white/15 bg-white/5 text-white/70 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    {q.toLocaleString("en-LK")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visible Bulk Quantity Price Tier Table */}
          {((product.discountTiers?.length ?? 0) > 0 || (product.specialDiscountMinQty ?? 0) > 0) && (
            <div className="border-t border-white/10 pt-2.5">
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-white/55">
                Bulk Quantity Rates (Click to apply)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(product.discountTiers ?? []).map((tier, idx) => {
                  const active =
                    quantity >= tier.minQty &&
                    !(product.discountTiers ?? []).some(
                      (other) => other.minQty > tier.minQty && quantity >= other.minQty,
                    );
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applyQuantity(tier.minQty)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] transition ${
                        active
                          ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 font-semibold"
                          : "border-white/10 bg-white/5 text-white/75 hover:border-white/30"
                      }`}
                    >
                      Qty {tier.minQty.toLocaleString("en-LK")}+ ·{" "}
                      {tier.unitPriceMinor != null && tier.unitPriceMinor > 0
                        ? `${formatLkr(tier.unitPriceMinor)}/u`
                        : `${tier.discountPct ?? 0}% off`}
                    </button>
                  );
                })}
                {product.specialDiscountMinQty != null && product.specialDiscountMinQty > 0 && (
                  <button
                    type="button"
                    onClick={() => applyQuantity(product.specialDiscountMinQty!)}
                    className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
                  >
                    {product.specialDiscountMinQty.toLocaleString("en-LK")}+ · Special Discount
                  </button>
                )}
              </div>
            </div>
          )}

          {est?.specialDiscountReached && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-400/40 bg-amber-500/15 p-3 text-xs text-amber-100">
              <div>
                <p className="font-bold text-amber-300">
                  Special Bulk Discount Available ({quantity.toLocaleString("en-LK")}+ units)
                </p>
                <p className="mt-0.5 text-amber-100/85">
                  Contact us directly for special bulk rates and custom production quotes.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                    `Hello Print X! I'm ordering ${quantity.toLocaleString("en-LK")} × ${product.name} (${sizeLabel}) and would like to ask about a special bulk discount.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#25D366] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0b1f13] hover:brightness-105"
                >
                  WhatsApp for Discount →
                </a>
                <Link
                  href="/contact"
                  className="rounded-full border border-amber-300/50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-400/20"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Import Media / Artwork */}
        <div>
          <label htmlFor="art" className="block text-xs font-semibold uppercase tracking-wider text-white/75">
            Import Media / Artwork
          </label>
          <input
            id="art"
            type="file"
            accept={ALLOWED.join(",")}
            onChange={(e) => onFile(e.target.files?.[0])}
            aria-describedby="art-help art-err"
            className="mt-2 block w-full rounded-lg border border-white/15 bg-black/30 p-2 text-xs text-white/80 file:mr-4 file:rounded-full file:border-0 file:bg-[#5b46f6] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
          />
          {mediaPreview && (
            <div className="mt-3 flex items-center gap-3 rounded-lg border border-white/15 bg-black/30 p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaPreview} alt="Imported media preview" className="h-14 w-20 rounded object-cover" />
              <div className="text-xs text-white/80">
                <p className="font-semibold text-white">{file?.name}</p>
                <p className="text-white/55">Media ready for print / WhatsApp</p>
              </div>
            </div>
          )}
          <p id="art-help" className="mt-2 text-xs text-white/55">
            PDF, PNG, JPEG, WEBP, SVG or TIFF up to 50 MB.
          </p>
          <p id="art-err" role="alert" className="mt-1 min-h-5 text-xs text-rose-400">{fileError}</p>
        </div>

        {/* Primary Actions: Add to Cart + Direct WhatsApp Redirect */}
        <div className="space-y-3 rounded-xl border border-[#5b46f6]/35 bg-[#5b46f6]/10 p-4">
          <button
            type="button"
            disabled={!est}
            onClick={handleAddToCart}
            className="w-full rounded-full bg-[#5b46f6] py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-[#4f3df5] disabled:opacity-50"
          >
            {tr.addToCart} ({est ? formatLkr(est.totalMinor) : "—"})
          </button>

          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 text-xs font-bold uppercase tracking-wider text-[#0b1f13] shadow-md transition hover:brightness-105"
          >
            <span>{tr.orderWhatsapp}</span>
          </a>

          {addedToast && (
            <p role="status" className="text-center text-xs font-medium text-emerald-300">
              ✓ Added to Cart! Click the Cart button in the top bar to check out.
            </p>
          )}
        </div>

        <fieldset className="space-y-3 border-t border-white/10 pt-5">
          <legend className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a799ff]">
            Or Quick Single-Item Checkout
          </legend>
          <div>
            <input
              name="name"
              placeholder="Full name"
              autoComplete="name"
              className="w-full rounded-lg border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name}</p>}
          </div>
          <div>
            <input
              name="email"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              className="w-full rounded-lg border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-400">{errors.email}</p>}
          </div>
          <div>
            <input
              name="whatsapp"
              type="tel"
              placeholder="WhatsApp (+94 77 123 4567)"
              autoComplete="tel"
              className="w-full rounded-lg border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#5b46f6] focus:outline-none"
            />
            {errors.whatsapp && <p className="mt-1 text-xs text-rose-400">{errors.whatsapp}</p>}
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={!est || submitting}
          className="w-full rounded-full border border-white/25 bg-white/5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/15 disabled:opacity-50"
        >
          {submitting ? "Creating print order..." : "Quick Submit Print Order"}
        </button>

        {created && (
          <div role="status" className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <p className="font-semibold">Order {created.reference} created · {created.status}</p>
            <p className="mt-1 text-xs">
              Total: {formatLkr(created.totalMinor)}.{" "}
              <Link href="/track" className="underline text-white">Track Order →</Link>
            </p>
          </div>
        )}
      </form>

      <aside className="space-y-4" aria-label="Estimate">
        <div className="space-y-2.5">
          <Placeholder
            src={activePreviewSrc}
            label={`${product.name} preview`}
            className="aspect-[4/3] rounded-2xl border-white/10 bg-[#181820]"
          />
          {!mediaPreview && galleryImages.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {galleryImages.map((imgSrc, idx) => {
                const active = idx === activeImageIdx;
                return (
                  <button
                    key={imgSrc + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View product image ${idx + 1}`}
                    className={`overflow-hidden rounded-lg border-2 transition ${
                      active ? "border-[#5b46f6] ring-2 ring-[#5b46f6]/40" : "border-white/15 opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgSrc} alt={`${product.name} ${idx + 1}`} className="h-14 w-18 object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="glass-panel rounded-2xl p-6" aria-live="polite">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#a799ff]">
            {tr.liveEstimate}
          </h2>
          {est ? (
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-white/60">Selected Size</dt><dd className="text-white">{sizeLabel}</dd></div>
              {colorLabel && <div className="flex justify-between"><dt className="text-white/60">Selected Color</dt><dd className="text-white">{colorLabel}</dd></div>}
              {sideLabel && <div className="flex justify-between"><dt className="text-white/60">Printing Sides</dt><dd className="text-white">{sideLabel}</dd></div>}
              <div className="flex justify-between"><dt className="text-white/60">Material</dt><dd className="text-white">{materialLabel}</dd></div>
              <div className="flex justify-between"><dt className="text-white/60">Finish</dt><dd className="text-white">{finishLabel}</dd></div>
              <div className="flex justify-between border-t border-white/10 pt-2.5">
                <dt className="text-white/60">Unit price</dt>
                <dd className="text-white">
                  {est.regularUnitMinor != null && (
                    <span className="mr-2 text-xs text-white/45 line-through">
                      {formatLkr(est.regularUnitMinor)}
                    </span>
                  )}
                  <span className={est.regularUnitMinor != null ? "font-semibold text-emerald-400" : ""}>
                    {formatLkr(est.unitMinor)}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between"><dt className="text-white/60">Subtotal ({quantity.toLocaleString("en-LK")} × {formatLkr(est.unitMinor)})</dt><dd className="text-white">{formatLkr(est.subtotalMinor)}</dd></div>
              {est.discountPct > 0 && (
                <div className="flex justify-between"><dt className="text-white/60">Volume discount</dt><dd className="text-emerald-400">−{est.discountPct}%</dd></div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-bold text-white">
                <dt>Total (est.)</dt><dd className="text-[#a799ff]">{formatLkr(est.totalMinor)}</dd>
              </div>
              {est.specialDiscountReached && (
                <div className="mt-2 rounded-lg border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                  Special bulk discount available for {quantity.toLocaleString("en-LK")}+ units —{" "}
                  <Link href="/contact" className="font-bold underline text-amber-300">
                    Contact us for special discounts →
                  </Link>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-4 text-sm text-rose-400">This combination is not available.</p>
          )}
          <ul className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-xs text-white/60">
            <li>Lead time: {product.leadTime} after proof approval.</li>
            <li>{product.proofRequired ? "A proof is sent for your approval before printing." : "No proof required."}</li>
            <li>Delivery or studio pickup is selected at cart checkout.</li>
          </ul>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center text-[11px]">
            <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-2 text-white/80">
              Island-wide Delivery
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-2 text-white/80">
              Quality Proofing
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-2 text-white/80">
              WhatsApp Support
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
