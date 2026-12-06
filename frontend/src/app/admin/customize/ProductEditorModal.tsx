"use client";

import { useState } from "react";
import type { DiscountTier, Option } from "@/data/products";
import type { CustomProduct } from "@/lib/products-store";
import { recallTrashedImage, trashPreviousImage, uploadMediaFile } from "@/lib/storage-client";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Field";

type PriceMode = "exact" | "add" | "factor";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getPriceMode(opt: Option): PriceMode {
  if (opt.priceMinor != null && opt.priceMinor > 0) return "exact";
  if (opt.addPerUnitMinor != null && opt.addPerUnitMinor !== 0) return "add";
  if (opt.factor != null && opt.factor !== 1) return "factor";
  return opt.addPerUnitMinor !== undefined && opt.factor === undefined ? "add" : "factor";
}

function getModeValue(opt: Option, mode: PriceMode): string {
  if (mode === "exact") return String(Math.round((opt.priceMinor ?? 0) / 100));
  if (mode === "add") return String(Math.round((opt.addPerUnitMinor ?? 0) / 100));
  return String(opt.factor ?? 1);
}

function previewUnitLkr(baseUnitMinor: number, opt: Option): number {
  if (opt.priceMinor != null && opt.priceMinor > 0) return Math.round(opt.priceMinor / 100);
  return Math.round((baseUnitMinor * (opt.factor ?? 1) + (opt.addPerUnitMinor ?? 0)) / 100);
}

function emptyDraft(): CustomProduct {
  return {
    slug: "",
    name: "",
    category: "Business",
    summary: "",
    baseUnitMinor: 2500,
    minQty: 1,
    quantities: [1, 10, 50, 100],
    discountTiers: [],
    specialDiscountMinQty: 1000,
    sizes: [
      { id: "std", label: "Standard", factor: 1 },
      { id: "lg", label: "Large", factor: 1.5 },
    ],
    colors: [
      { id: "cmyk", label: "Full Color (CMYK)", hex: "#5b46f6", addPerUnitMinor: 0 },
      { id: "bw", label: "Black & White", hex: "#111827", addPerUnitMinor: 0 },
      { id: "gold", label: "Gold Foil Accent", hex: "#d4a853", addPerUnitMinor: 1500 },
    ],
    materials: [
      { id: "300g", label: "300gsm art card", factor: 1 },
      { id: "350g", label: "350gsm matte", factor: 1.2 },
    ],
    finishes: [
      { id: "none", label: "No finish", addPerUnitMinor: 0 },
      { id: "lam", label: "Matte lamination", addPerUnitMinor: 400 },
    ],
    proofRequired: true,
    leadTime: "3 working days",
    customImage: "",
    images: [],
  };
}

function VariationPriceControl({
  opt,
  baseUnitMinor,
  onChange,
}: {
  opt: Option;
  baseUnitMinor: number;
  onChange: (patch: Partial<Option>) => void;
}) {
  const [mode, setMode] = useState<PriceMode>(() => getPriceMode(opt));
  const [rawVal, setRawVal] = useState(() => getModeValue(opt, getPriceMode(opt)));

  function handleModeChange(nextMode: PriceMode) {
    setMode(nextMode);
    if (nextMode === "exact") {
      const lkr = previewUnitLkr(baseUnitMinor, opt);
      setRawVal(String(lkr));
      onChange({ priceMinor: lkr * 100, factor: undefined, addPerUnitMinor: undefined });
    } else if (nextMode === "add") {
      const add = Math.round((opt.addPerUnitMinor ?? 0) / 100);
      setRawVal(String(add));
      onChange({ addPerUnitMinor: add * 100, priceMinor: undefined, factor: undefined });
    } else {
      const f = opt.factor ?? 1;
      setRawVal(String(f));
      onChange({ factor: f, priceMinor: undefined, addPerUnitMinor: undefined });
    }
  }

  function handleValChange(text: string) {
    setRawVal(text);
    const num = Number(text);
    if (!Number.isFinite(num) || text.trim() === "") return;
    if (mode === "exact") {
      onChange({ priceMinor: Math.max(0, Math.round(num * 100)), factor: undefined, addPerUnitMinor: undefined });
    } else if (mode === "add") {
      onChange({ addPerUnitMinor: Math.max(0, Math.round(num * 100)), priceMinor: undefined, factor: undefined });
    } else {
      onChange({ factor: Math.max(0.05, num), priceMinor: undefined, addPerUnitMinor: undefined });
    }
  }

  const realLkr = previewUnitLkr(baseUnitMinor, opt);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <select
        value={mode}
        onChange={(e) => handleModeChange(e.target.value as PriceMode)}
        aria-label="Pricing method"
        className="rounded-sm border border-line bg-ivory px-2 py-1.5 text-xs font-medium text-forest"
      >
        <option value="exact">Exact LKR</option>
        <option value="add">+ Extra LKR</option>
        <option value="factor">Multiplier (×)</option>
      </select>
      <input
        type="number"
        step={mode === "factor" ? "0.05" : "1"}
        min="0"
        value={rawVal}
        onChange={(e) => handleValChange(e.target.value)}
        className="w-24 rounded-sm border border-line bg-ivory px-2.5 py-1.5 text-sm text-ink"
        placeholder={mode === "factor" ? "1.0" : "0"}
      />
      <span className="font-mono text-[11px] text-forest/70 whitespace-nowrap">
        {mode === "add" ? `(+LKR ${Math.round((opt.addPerUnitMinor ?? 0) / 100)})` : `= LKR ${realLkr.toLocaleString("en-LK")}`}
      </span>
    </div>
  );
}

export function ProductEditorModal({
  initialProduct,
  isNew,
  onSave,
  onClose,
}: {
  initialProduct: CustomProduct | null;
  isNew: boolean;
  onSave: (product: CustomProduct) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<CustomProduct>(() => {
    if (!initialProduct) return emptyDraft();
    return {
      ...initialProduct,
      colors: initialProduct.colors?.length
        ? initialProduct.colors
        : [{ id: "cmyk", label: "Full Color (CMYK)", hex: "#5b46f6", addPerUnitMinor: 0 }],
      images: initialProduct.images ?? [],
    };
  });
  const [priceInput, setPriceInput] = useState(() =>
    String(Math.round((initialProduct?.baseUnitMinor ?? 2500) / 100)),
  );
  const [minQtyInput, setMinQtyInput] = useState(() =>
    String(initialProduct?.minQty ?? 1),
  );
  const [qtyInput, setQtyInput] = useState(() =>
    (initialProduct?.quantities ?? [1, 10, 50, 100]).join(", "),
  );
  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>(() =>
    initialProduct?.discountTiers ? [...initialProduct.discountTiers] : [],
  );
  const [specialLimitInput, setSpecialLimitInput] = useState(() =>
    initialProduct?.specialDiscountMinQty ? String(initialProduct.specialDiscountMinQty) : "",
  );
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [prevMainImage, setPrevMainImage] = useState<string | null>(null);
  const [removedGallery, setRemovedGallery] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleMainImageUpload(file: File | undefined) {
    if (!file) return;
    if (file.size > 10_000_000) {
      setError("Please choose an image under 10 MB.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const oldUrl = draft.customImage;
      const { url } = await uploadMediaFile(file, "products");
      if (oldUrl && oldUrl !== url) {
        setPrevMainImage(oldUrl);
        void trashPreviousImage(oldUrl, `Product: ${draft.name || "New"} (Main)`, `product:${draft.slug}:main`);
      }
      setDraft((prev) => ({ ...prev, customImage: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRecallMainImage() {
    if (!prevMainImage) return;
    const currentUrl = draft.customImage;
    await recallTrashedImage({ url: prevMainImage });
    if (currentUrl && currentUrl !== prevMainImage) {
      void trashPreviousImage(currentUrl, `Product: ${draft.name || "New"} (Main)`, `product:${draft.slug}:main`);
    }
    setDraft((prev) => ({ ...prev, customImage: prevMainImage }));
    setPrevMainImage(currentUrl ?? null);
  }

  async function handleGalleryUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (file.size > 10_000_000) {
        setError(`"${file.name}" is larger than 10 MB.`);
        continue;
      }
      try {
        const { url } = await uploadMediaFile(file, "products");
        added.push(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to upload "${file.name}".`);
      }
    }
    if (added.length > 0) {
      setDraft((prev) => ({ ...prev, images: [...(prev.images ?? []), ...added] }));
    }
    setUploading(false);
  }

  function addGalleryUrl() {
    const url = galleryUrlInput.trim();
    if (!url) return;
    setDraft((prev) => ({ ...prev, images: [...(prev.images ?? []), url] }));
    setGalleryUrlInput("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const name = draft.name.trim();
    if (!name) return setError("Enter a product name.");
    const summary = draft.summary.trim();
    if (!summary) return setError("Enter product details / summary.");

    const parsedPrice = Number(priceInput);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return setError("Enter a valid Base Unit Price (LKR).");
    }
    const baseUnitMinor = Math.max(0, Math.round(parsedPrice * 100));

    const finalSlug = slugify(draft.slug || name) || `product-${Date.now()}`;
    const parsedMinQty = Math.max(1, Math.floor(Number(minQtyInput) || 1));
    const parsedQtys = qtyInput
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= parsedMinQty);
    const quantities = parsedQtys.length > 0 ? parsedQtys : [parsedMinQty];

    const cleanTiers = discountTiers
      .filter((t) => Number.isFinite(t.minQty) && t.minQty >= 1 && Number.isFinite(t.unitPriceMinor) && (t.unitPriceMinor ?? 0) > 0)
      .map((t) => ({ minQty: Math.floor(t.minQty), unitPriceMinor: Math.round(t.unitPriceMinor!) }))
      .sort((a, b) => a.minQty - b.minQty);

    const parsedSpecial = Number(specialLimitInput);
    const specialDiscountMinQty =
      specialLimitInput.trim() !== "" && Number.isFinite(parsedSpecial) && parsedSpecial > 0
        ? Math.floor(parsedSpecial)
        : undefined;

    if (draft.sizes.length === 0 || draft.sizes.some((s) => !s.label.trim())) {
      return setError("Every size variation must have a label.");
    }
    if ((draft.colors ?? []).some((c) => !c.label.trim())) {
      return setError("Every color variation must have a label.");
    }
    if (draft.materials.length === 0 || draft.materials.some((m) => !m.label.trim())) {
      return setError("Every material variation must have a label.");
    }
    if (draft.finishes.length === 0 || draft.finishes.some((f) => !f.label.trim())) {
      return setError("Every finish variation must have a label.");
    }

    onSave({
      ...draft,
      name,
      slug: finalSlug,
      summary,
      baseUnitMinor,
      minQty: parsedMinQty,
      quantities,
      discountTiers: cleanTiers,
      specialDiscountMinQty,
    });
  }

  function updateOptionList(
    key: "sizes" | "colors" | "sides" | "materials" | "finishes",
    idx: number,
    patch: Partial<Option>,
  ) {
    const list = [...(draft[key] ?? [])];
    list[idx] = { ...list[idx]!, ...patch };
    setDraft({ ...draft, [key]: list });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? "Add Custom Print Product" : "Edit Print Product"}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-sm border border-line bg-paper p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
              E-Commerce Catalog
            </span>
            <h3 className="font-display text-2xl text-forest">
              {isNew ? "Add Custom Print Product" : `Edit: ${draft.name}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-line px-3 py-1 text-xs font-medium text-muted hover:text-forest"
          >
            Cancel ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {error && (
            <p role="alert" className="rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-danger">
              {error}
            </p>
          )}

          {/* Basic Product Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Product Name *"
              name="prod-name"
              placeholder="e.g. Custom Mug / Foil Brochure"
              value={draft.name}
              onChange={(e) => {
                const val = (e.target as HTMLInputElement).value;
                setDraft({
                  ...draft,
                  name: val,
                  slug: isNew ? slugify(val) : draft.slug,
                });
              }}
            />
            <TextField
              label="URL Slug"
              name="prod-slug"
              placeholder="custom-mug"
              value={draft.slug}
              onChange={(e) => setDraft({ ...draft, slug: slugify((e.target as HTMLInputElement).value) })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-forest">Category</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as CustomProduct["category"] })
                }
                className="mt-2 block w-full rounded-sm border border-line bg-ivory px-3 py-2 text-sm text-ink"
              >
                <option value="Business">Business</option>
                <option value="Marketing">Marketing</option>
                <option value="Large format">Large format</option>
                <option value="Stationery">Stationery</option>
              </select>
            </div>
            <TextField
              label="Lead Time"
              name="prod-lead"
              placeholder="3 working days"
              value={draft.leadTime}
              onChange={(e) => setDraft({ ...draft, leadTime: (e.target as HTMLInputElement).value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-forest">Product Details / Description *</label>
            <textarea
              rows={2}
              placeholder="Describe the material, print quality, and best use cases..."
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="mt-1.5 w-full rounded-sm border border-line bg-ivory px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
            />
          </div>

          {/* Pricing & Quantities */}
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label="Base Unit Price (LKR)"
              name="prod-price"
              type="number"
              step="0.01"
              min="0"
              value={priceInput}
              onChange={(e) => {
                const raw = (e.target as HTMLInputElement).value;
                setPriceInput(raw);
                const parsed = Number(raw);
                if (raw.trim() !== "" && Number.isFinite(parsed) && parsed >= 0) {
                  setDraft((prev) => ({ ...prev, baseUnitMinor: Math.round(parsed * 100) }));
                }
              }}
            />
            <TextField
              label="Minimum Quantity"
              name="prod-minqty"
              type="number"
              min="1"
              placeholder="1"
              value={minQtyInput}
              onChange={(e) => setMinQtyInput((e.target as HTMLInputElement).value)}
            />
            <TextField
              label="Quick-Select Quantities"
              name="prod-qtys"
              placeholder="1, 10, 50, 100"
              value={qtyInput}
              onChange={(e) => setQtyInput((e.target as HTMLInputElement).value)}
            />
          </div>

          {/* Bulk Quantity Pricing & Special Discount Limit */}
          <div className="space-y-4 rounded-sm border border-line bg-ivory/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-forest">Quantity Pricing Tiers &amp; Special Quote Limit</h4>
                <p className="text-xs text-muted">
                  Customers can enter any quantity from {minQtyInput || 1} upwards. Set a direct unit price (LKR) for bulk quantities and a limit for &ldquo;Contact us for special discounts&rdquo;.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDiscountTiers((prev) => [
                    ...prev,
                    { minQty: 50, unitPriceMinor: draft.baseUnitMinor },
                  ])
                }
              >
                + Add Price Tier
              </Button>
            </div>

            {discountTiers.length > 0 ? (
              <div className="space-y-2">
                {discountTiers.map((tier, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 rounded-sm bg-paper p-2 border border-line">
                    <span className="text-xs font-medium text-forest">When Qty ≥</span>
                    <input
                      type="number"
                      min="1"
                      value={tier.minQty}
                      onChange={(e) => {
                        const next = [...discountTiers];
                        next[idx] = { ...next[idx]!, minQty: Number(e.target.value) || 1 };
                        setDiscountTiers(next);
                      }}
                      className="w-24 rounded-sm border border-line bg-ivory px-2.5 py-1 text-sm text-ink"
                    />
                    <span className="text-xs font-medium text-forest">→ Unit Price (LKR)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={Math.round((tier.unitPriceMinor ?? 0) / 100)}
                      onChange={(e) => {
                        const next = [...discountTiers];
                        next[idx] = {
                          ...next[idx]!,
                          unitPriceMinor: Math.max(0, Math.round((Number(e.target.value) || 0) * 100)),
                          discountPct: undefined,
                        };
                        setDiscountTiers(next);
                      }}
                      className="w-28 rounded-sm border border-line bg-ivory px-2.5 py-1 text-sm text-ink"
                    />
                    <span className="text-xs text-muted">/ unit</span>
                    <button
                      type="button"
                      onClick={() => setDiscountTiers(discountTiers.filter((_, i) => i !== idx))}
                      className="ml-auto px-2 text-xs text-danger hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">No bulk quantity price tiers added yet. Click &ldquo;+ Add Price Tier&rdquo; to set lower unit prices for larger orders.</p>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
              <label htmlFor="prod-special-limit" className="text-xs font-semibold text-forest">
                Special Discount Limit (show &ldquo;Contact us for special discounts&rdquo; when Qty ≥):
              </label>
              <input
                id="prod-special-limit"
                type="number"
                min="0"
                placeholder="e.g. 1000 (blank = off)"
                value={specialLimitInput}
                onChange={(e) => setSpecialLimitInput(e.target.value)}
                className="w-44 rounded-sm border border-line bg-paper px-3 py-1.5 text-sm text-ink"
              />
            </div>
          </div>

          {/* Primary Image + Gallery */}
          <div className="space-y-4 rounded-sm border border-line bg-ivory/60 p-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-sm font-medium text-forest">Main Product Image</label>
                {prevMainImage && (
                  <button
                    type="button"
                    onClick={handleRecallMainImage}
                    className="rounded-sm border border-amber-400 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    ↩ Recall Previous Image (48h)
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {draft.customImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={draft.customImage}
                    alt="Main Preview"
                    className="h-20 w-28 rounded-sm border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-28 items-center justify-center rounded-sm border border-dashed border-line bg-paper text-[11px] text-muted">
                    Default SVG
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleMainImageUpload(e.target.files?.[0])}
                    className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-forest file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Or paste main image URL (/images/... or https://...)"
                    value={draft.customImage ?? ""}
                    onChange={(e) => setDraft({ ...draft, customImage: e.target.value })}
                    className="w-full rounded-sm border border-line bg-paper px-3 py-1.5 text-xs text-ink"
                  />
                </div>
              </div>
            </div>

            {/* Additional Gallery Images */}
            <div className="border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-sm font-medium text-forest">More Product Images (Gallery)</label>
                  <p className="text-xs text-muted">
                    Add extra photos, angles, or sample prints. Customers can browse them on the product page.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {removedGallery.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const last = removedGallery[removedGallery.length - 1]!;
                        await recallTrashedImage({ url: last });
                        setRemovedGallery((prev) => prev.slice(0, -1));
                        setDraft((prev) => ({ ...prev, images: [...(prev.images ?? []), last] }));
                      }}
                      className="rounded-sm border border-amber-400 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      ↩ Recall Removed ({removedGallery.length})
                    </button>
                  )}
                  <label className="cursor-pointer rounded-sm border border-forest bg-paper px-3 py-1.5 text-xs font-semibold text-forest hover:bg-forest hover:text-white transition">
                    + Upload More Images
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleGalleryUpload(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="Or paste extra image URL and click Add"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  className="flex-1 rounded-sm border border-line bg-paper px-3 py-1.5 text-xs text-ink"
                />
                <Button type="button" variant="secondary" onClick={addGalleryUrl}>
                  + Add URL
                </Button>
              </div>

              {(draft.images?.length ?? 0) > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {(draft.images ?? []).map((imgUrl, idx) => (
                    <div key={idx} className="group relative overflow-hidden rounded-sm border border-line bg-paper">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="h-20 w-full object-cover" />
                      <div className="flex items-center justify-between bg-black/75 px-1.5 py-1 text-[10px] text-white">
                        <button
                          type="button"
                          onClick={() => {
                            const currentMain = draft.customImage;
                            const nextGallery = (draft.images ?? []).filter((_, i) => i !== idx);
                            if (currentMain) nextGallery.push(currentMain);
                            setDraft({ ...draft, customImage: imgUrl, images: nextGallery });
                          }}
                          className="hover:underline"
                        >
                          Make Main
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRemovedGallery((prev) => [...prev, imgUrl]);
                            void trashPreviousImage(imgUrl, `Product: ${draft.name || "New"} (Gallery)`);
                            setDraft({
                              ...draft,
                              images: (draft.images ?? []).filter((_, i) => i !== idx),
                            });
                          }}
                          className="text-rose-300 hover:underline"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Size Variations */}
          <div className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-forest">Size Variations</h4>
                <p className="text-xs text-muted">
                  Choose Exact LKR price, + Extra LKR/unit, or Multiplier (×) for each size.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sizes: [
                      ...draft.sizes,
                      {
                        id: `sz-${Date.now()}`,
                        label: "New Size",
                        priceMinor: draft.baseUnitMinor,
                      },
                    ],
                  })
                }
              >
                + Add Size
              </Button>
            </div>
            <div className="space-y-2">
              {draft.sizes.map((sz, i) => (
                <div key={sz.id + i} className="flex flex-wrap items-center gap-2 rounded-sm bg-ivory/50 p-2">
                  <input
                    value={sz.label}
                    placeholder="Size label (e.g. A4 · 210 × 297 mm)"
                    onChange={(e) => updateOptionList("sizes", i, { label: e.target.value })}
                    className="min-w-[180px] flex-1 rounded-sm border border-line bg-paper px-3 py-1.5 text-sm text-ink"
                  />
                  <VariationPriceControl
                    opt={sz}
                    baseUnitMinor={draft.baseUnitMinor}
                    onChange={(patch) => updateOptionList("sizes", i, patch)}
                  />
                  {draft.sizes.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, sizes: draft.sizes.filter((_, idx) => idx !== i) })
                      }
                      className="px-2 text-xs text-danger hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Color Variations */}
          <div className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-forest">Color Variations</h4>
                <p className="text-xs text-muted">
                  Set swatch color and Exact LKR, + Extra LKR, or Multiplier when selected.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDraft({
                    ...draft,
                    colors: [
                      ...(draft.colors ?? []),
                      { id: `col-${Date.now()}`, label: "Custom Color", hex: "#e11d48", addPerUnitMinor: 0 },
                    ],
                  })
                }
              >
                + Add Color
              </Button>
            </div>
            <div className="space-y-2">
              {(draft.colors ?? []).map((col, i) => (
                <div key={col.id + i} className="flex flex-wrap items-center gap-2 rounded-sm bg-ivory/50 p-2">
                  <input
                    type="color"
                    value={col.hex ?? "#5b46f6"}
                    onChange={(e) => updateOptionList("colors", i, { hex: e.target.value })}
                    aria-label="Color swatch"
                    className="h-9 w-10 cursor-pointer rounded-sm border border-line bg-paper p-0.5"
                  />
                  <input
                    value={col.label}
                    placeholder="Color name (e.g. Midnight Blue)"
                    onChange={(e) => updateOptionList("colors", i, { label: e.target.value })}
                    className="min-w-[160px] flex-1 rounded-sm border border-line bg-paper px-3 py-1.5 text-sm text-ink"
                  />
                  <VariationPriceControl
                    opt={col}
                    baseUnitMinor={draft.baseUnitMinor}
                    onChange={(patch) => updateOptionList("colors", i, patch)}
                  />
                  {(draft.colors ?? []).length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          colors: (draft.colors ?? []).filter((_, idx) => idx !== i),
                        })
                      }
                      className="px-2 text-xs text-danger hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Material Variations */}
          <div className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-forest">Material Variations</h4>
                <p className="text-xs text-muted">Configure paper/board/vinyl options and their pricing.</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDraft({
                    ...draft,
                    materials: [
                      ...draft.materials,
                      { id: `mat-${Date.now()}`, label: "New Material", factor: 1 },
                    ],
                  })
                }
              >
                + Add Material
              </Button>
            </div>
            <div className="space-y-2">
              {draft.materials.map((mat, i) => (
                <div key={mat.id + i} className="flex flex-wrap items-center gap-2 rounded-sm bg-ivory/50 p-2">
                  <input
                    value={mat.label}
                    placeholder="Material name"
                    onChange={(e) => updateOptionList("materials", i, { label: e.target.value })}
                    className="min-w-[180px] flex-1 rounded-sm border border-line bg-paper px-3 py-1.5 text-sm text-ink"
                  />
                  <VariationPriceControl
                    opt={mat}
                    baseUnitMinor={draft.baseUnitMinor}
                    onChange={(patch) => updateOptionList("materials", i, patch)}
                  />
                  {draft.materials.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, materials: draft.materials.filter((_, idx) => idx !== i) })
                      }
                      className="px-2 text-xs text-danger hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Finish Variations */}
          <div className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-forest">Finish Variations</h4>
                <p className="text-xs text-muted">Configure lamination, spot UV, framing, or finishing options.</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDraft({
                    ...draft,
                    finishes: [
                      ...draft.finishes,
                      { id: `fin-${Date.now()}`, label: "New Finish", addPerUnitMinor: 0 },
                    ],
                  })
                }
              >
                + Add Finish
              </Button>
            </div>
            <div className="space-y-2">
              {draft.finishes.map((fin, i) => (
                <div key={fin.id + i} className="flex flex-wrap items-center gap-2 rounded-sm bg-ivory/50 p-2">
                  <input
                    value={fin.label}
                    placeholder="Finish name"
                    onChange={(e) => updateOptionList("finishes", i, { label: e.target.value })}
                    className="min-w-[180px] flex-1 rounded-sm border border-line bg-paper px-3 py-1.5 text-sm text-ink"
                  />
                  <VariationPriceControl
                    opt={fin}
                    baseUnitMinor={draft.baseUnitMinor}
                    onChange={(patch) => updateOptionList("finishes", i, patch)}
                  />
                  {draft.finishes.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, finishes: draft.finishes.filter((_, idx) => idx !== i) })
                      }
                      className="px-2 text-xs text-danger hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Printing Sides (Optional: Single-Sided / Double-Sided) */}
          <div className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-forest">Printing Sides (Optional)</h4>
                <p className="text-xs text-muted">
                  Add Single-Sided / Double-Sided options if applicable (e.g. flyers, business cards, PVC cards).
                </p>
              </div>
              <div className="flex gap-2">
                {(draft.sides?.length ?? 0) === 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        sides: [
                          { id: "single", label: "Single-Sided", addPerUnitMinor: 0 },
                          { id: "double", label: "Double-Sided", factor: 1.5 },
                        ],
                      })
                    }
                  >
                    + Enable Single / Double Sided
                  </Button>
                )}
                {(draft.sides?.length ?? 0) > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        sides: [
                          ...(draft.sides ?? []),
                          { id: `side-${Date.now()}`, label: "Custom Side", addPerUnitMinor: 0 },
                        ],
                      })
                    }
                  >
                    + Add Side Option
                  </Button>
                )}
              </div>
            </div>
            {(draft.sides?.length ?? 0) > 0 && (
              <div className="space-y-2">
                {(draft.sides ?? []).map((sd, i) => (
                  <div key={sd.id + i} className="flex flex-wrap items-center gap-2 rounded-sm bg-ivory/50 p-2">
                    <input
                      value={sd.label}
                      placeholder="e.g. Single-Sided / Double-Sided"
                      onChange={(e) => updateOptionList("sides", i, { label: e.target.value })}
                      className="min-w-[180px] flex-1 rounded-sm border border-line bg-paper px-3 py-1.5 text-sm text-ink"
                    />
                    <VariationPriceControl
                      opt={sd}
                      baseUnitMinor={draft.baseUnitMinor}
                      onChange={(patch) => updateOptionList("sides", i, patch)}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          sides: (draft.sides ?? []).filter((_, idx) => idx !== i),
                        })
                      }
                      className="px-2 text-xs text-danger hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-line pt-4">
            {uploading && (
              <span className="mr-auto self-center font-mono text-xs text-accent">
                Uploading to storage...
              </span>
            )}
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              {isNew ? "Add Custom Product to Shop" : "Update Product"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
