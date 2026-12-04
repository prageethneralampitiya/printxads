import type { Option, Product } from "@/data/products";

export type Selection = { sizeId: string; colorId?: string; materialId: string; finishId: string; quantity: number };
export type Estimate = { unitMinor: number; subtotalMinor: number; discountPct: number; totalMinor: number };

const find = (list: Option[], id: string) => list.find((o) => o.id === id);

/** Volume discount tiers: larger runs cost less per unit. */
export function discountPct(quantity: number): number {
  if (quantity >= 5000) return 25;
  if (quantity >= 1000) return 15;
  if (quantity >= 500) return 10;
  if (quantity >= 250) return 5;
  return 0;
}

function applyOptionPrice(currentMinor: number, opt?: Option): number {
  if (!opt) return currentMinor;
  if (opt.priceMinor != null && opt.priceMinor > 0) {
    return opt.priceMinor;
  }
  return currentMinor * (opt.factor ?? 1) + (opt.addPerUnitMinor ?? 0);
}

/** Lowest starting unit price for catalog cards, respecting exact-price variations. */
export function minProductUnitMinor(product: Product): number {
  const sizePrices = product.sizes.map((s) =>
    s.priceMinor != null && s.priceMinor > 0
      ? s.priceMinor
      : Math.round(product.baseUnitMinor * (s.factor ?? 1) + (s.addPerUnitMinor ?? 0)),
  );
  return sizePrices.length > 0 ? Math.min(...sizePrices) : product.baseUnitMinor;
}

/**
 * Indicative estimate only. Final price is confirmed server-side / by staff.
 * Returns null for invalid selections (never throws on user input).
 */
export function estimate(product: Product, sel: Selection): Estimate | null {
  const size = find(product.sizes, sel.sizeId);
  const material = find(product.materials, sel.materialId);
  const finish = find(product.finishes, sel.finishId);
  const color = product.colors?.length && sel.colorId ? find(product.colors, sel.colorId) : undefined;
  if (!size || !material || !finish) return null;
  if (product.colors?.length && sel.colorId && !color) return null;
  if (!Number.isInteger(sel.quantity) || sel.quantity < product.minQty || sel.quantity > 100000) return null;

  let unit = applyOptionPrice(product.baseUnitMinor, size);
  unit = applyOptionPrice(unit, material);
  unit = applyOptionPrice(unit, color);
  unit = applyOptionPrice(unit, finish);

  const unitMinor = Math.round(unit);
  const subtotalMinor = unitMinor * sel.quantity;
  const pct = discountPct(sel.quantity);
  const totalMinor = Math.round((subtotalMinor * (100 - pct)) / 100);
  return { unitMinor, subtotalMinor, discountPct: pct, totalMinor };
}
