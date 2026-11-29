"use client";

import { useState } from "react";
import type { Option } from "@/data/products";
import type { CustomProduct } from "@/lib/products-store";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Field";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function emptyDraft(): CustomProduct {
  return {
    slug: "",
    name: "",
    category: "Business",
    summary: "",
    baseUnitMinor: 2500,
    minQty: 50,
    quantities: [50, 100, 250, 500],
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
  };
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
    };
  });
  const [qtyInput, setQtyInput] = useState(() =>
    (initialProduct?.quantities ?? [50, 100, 250, 500]).join(", "),
  );
  const [error, setError] = useState("");

  function handleImageUpload(file: File | undefined) {
    if (!file) return;
    if (file.size > 1_500_000) {
      setError("Please choose an image under 1.5 MB for local browser storage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraft((prev) => ({ ...prev, customImage: reader.result as string }));
        setError("");
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const name = draft.name.trim();
    if (!name) return setError("Enter a product name.");
    const summary = draft.summary.trim();
    if (!summary) return setError("Enter product details / summary.");

    const finalSlug = slugify(draft.slug || name) || `product-${Date.now()}`;
    const parsedQtys = qtyInput
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1);
    const quantities = parsedQtys.length > 0 ? parsedQtys : [draft.minQty];
    const minQty = Math.min(...quantities);

    if (draft.sizes.length === 0 || draft.sizes.some((s) => !s.label.trim())) {
      return setError("Every size variation must have a label.");
    }
    if ((draft.colors ?? []).some((c) => !c.label.trim())) {
      return setError("Every color variation must have a label.");
    }

    onSave({
      ...draft,
      name,
      slug: finalSlug,
      summary,
      minQty,
      quantities,
    });
  }

  function updateSize(idx: number, patch: Partial<Option>) {
    const next = [...draft.sizes];
    next[idx] = { ...next[idx]!, ...patch };
    setDraft({ ...draft, sizes: next });
  }

  function updateColor(idx: number, patch: Partial<Option>) {
    const list = [...(draft.colors ?? [])];
    list[idx] = { ...list[idx]!, ...patch };
    setDraft({ ...draft, colors: list });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? "Add Custom Print Product" : "Edit Print Product"}
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-line bg-paper p-6 shadow-2xl">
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
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Base Unit Price (LKR)"
              name="prod-price"
              type="number"
              value={String(Math.round(draft.baseUnitMinor / 100))}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  baseUnitMinor: Math.max(1, Number((e.target as HTMLInputElement).value) || 0) * 100,
                })
              }
            />
            <TextField
              label="Available Quantities (comma-separated)"
              name="prod-qtys"
              placeholder="50, 100, 250, 500"
              value={qtyInput}
              onChange={(e) => setQtyInput((e.target as HTMLInputElement).value)}
            />
          </div>

          {/* Media Import */}
          <div className="space-y-2 rounded-sm border border-line bg-ivory/60 p-4">
            <label className="block text-sm font-medium text-forest">Import Product Media / Image</label>
            <div className="flex flex-wrap items-center gap-4">
              {draft.customImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={draft.customImage}
                  alt="Preview"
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
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                  className="block w-full text-xs text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-forest file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                <input
                  type="text"
                  placeholder="Or paste image URL (/images/... or https://...)"
                  value={draft.customImage ?? ""}
                  onChange={(e) => setDraft({ ...draft, customImage: e.target.value })}
                  className="w-full rounded-sm border border-line bg-paper px-3 py-1.5 text-xs text-ink"
                />
              </div>
            </div>
          </div>

          {/* Size Variations */}
          <div className="space-y-3 rounded-sm border border-line p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-forest">Size Variations</h4>
                <p className="text-xs text-muted">Price multiplier scales the base unit price (e.g. 1.0 = base, 1.5 = +50%).</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sizes: [...draft.sizes, { id: `sz-${Date.now()}`, label: "New Size", factor: 1.25 }],
                  })
                }
              >
                + Add Size
              </Button>
            </div>
            <div className="space-y-2">
              {draft.sizes.map((sz, i) => (
                <div key={sz.id + i} className="grid grid-cols-[1fr_130px_auto] items-center gap-2">
                  <input
                    value={sz.label}
                    placeholder="Size label (e.g. A4 · 210 × 297 mm)"
                    onChange={(e) => updateSize(i, { label: e.target.value })}
                    className="rounded-sm border border-line bg-ivory px-3 py-1.5 text-sm text-ink"
                  />
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    value={sz.factor ?? 1}
                    onChange={(e) => updateSize(i, { factor: Number(e.target.value) || 1 })}
                    title="Price multiplier"
                    className="rounded-sm border border-line bg-ivory px-3 py-1.5 text-sm text-ink"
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
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-forest">Color Variations</h4>
                <p className="text-xs text-muted">Add color options with swatch hex and optional extra LKR per unit.</p>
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
                <div key={col.id + i} className="grid grid-cols-[42px_1fr_130px_auto] items-center gap-2">
                  <input
                    type="color"
                    value={col.hex ?? "#5b46f6"}
                    onChange={(e) => updateColor(i, { hex: e.target.value })}
                    aria-label="Color swatch"
                    className="h-9 w-10 cursor-pointer rounded-sm border border-line bg-ivory p-0.5"
                  />
                  <input
                    value={col.label}
                    placeholder="Color name (e.g. Midnight Blue)"
                    onChange={(e) => updateColor(i, { label: e.target.value })}
                    className="rounded-sm border border-line bg-ivory px-3 py-1.5 text-sm text-ink"
                  />
                  <input
                    type="number"
                    min="0"
                    value={Math.round((col.addPerUnitMinor ?? 0) / 100)}
                    onChange={(e) =>
                      updateColor(i, { addPerUnitMinor: (Number(e.target.value) || 0) * 100 })
                    }
                    placeholder="+LKR / unit"
                    title="Extra LKR per unit"
                    className="rounded-sm border border-line bg-ivory px-3 py-1.5 text-sm text-ink"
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

          <div className="flex justify-end gap-3 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {isNew ? "Add Custom Product to Shop" : "Update Product"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
