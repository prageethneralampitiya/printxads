import type { DiscountTier, Option, Product } from "@/data/products";

export type Selection = {
  sizeId: string;
  colorId?: string;
  sideId?: string;
  materialId: string;
  finishId: string;
  quantity: number;
};
export type Estimate = {
  unitMinor: number;
  regularUnitMinor?: number;
  subtotalMinor: number;
  discountPct: number;
  totalMinor: number;
  specialDiscountReached: boolean;
};

const find = (list: Option[], id: string) => list.find((o) => o.id === id);

export const DEFAULT_DISCOUNT_TIERS: DiscountTier[] = [
  { minQty: 250, discountPct: 5 },
  { minQty: 500, discountPct: 10 },
  { minQty: 1000, discountPct: 15 },
  { minQty: 5000, discountPct: 25 },
];

/** Volume discount tiers: larger runs cost less per unit. */
export function discountPct(quantity: number): number {
  if (quantity >= 5000) return 25;
  if (quantity >= 1000) return 15;
  if (quantity >= 500) return 10;
  if (quantity >= 250) return 5;
  return 0;
}

/** Find the highest matching custom tier for a quantity. */
export function matchingTier(product: Product, quantity: number): DiscountTier | null {
  if (!product.discountTiers?.length) return null;
  const sorted = [...product.discountTiers]
    .filter((t) => t.minQty > 0 && quantity >= t.minQty)
    .sort((a, b) => b.minQty - a.minQty);
  return sorted[0] ?? null;
}

/** Per-product discount percentage, falling back to global tiers if not customized. */
export function productDiscountPct(product: Product, quantity: number): number {
  if (product.discountTiers === undefined) return discountPct(quantity);
  const tier = matchingTier(product, quantity);
  if (!tier || tier.discountPct == null) return 0;
  return Math.min(99, Math.max(0, tier.discountPct));
}

/** Returns the next higher quantity tier the customer hasn't reached yet, if any. */
export function nextDiscountTier(product: Product, quantity: number): DiscountTier | null {
  const tiers = (product.discountTiers ?? DEFAULT_DISCOUNT_TIERS)
    .filter((t) => t.minQty > quantity && ((t.unitPriceMinor ?? 0) > 0 || (t.discountPct ?? 0) > 0))
    .sort((a, b) => a.minQty - b.minQty);
  return tiers[0] ?? null;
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
  const side = product.sides?.length && sel.sideId ? find(product.sides, sel.sideId) : undefined;
  if (!size || !material || !finish) return null;
  if (product.colors?.length && sel.colorId && !color) return null;
  if (product.sides?.length && sel.sideId && !side) return null;
  if (!Number.isInteger(sel.quantity) || sel.quantity < product.minQty || sel.quantity > 1_000_000) return null;

  let unit = applyOptionPrice(product.baseUnitMinor, size);
  unit = applyOptionPrice(unit, material);
  unit = applyOptionPrice(unit, color);
  unit = applyOptionPrice(unit, side);
  unit = applyOptionPrice(unit, finish);

  const regularUnitMinor = Math.round(unit);
  const tier = matchingTier(product, sel.quantity);
  const hasDirectTierPrice = tier?.unitPriceMinor != null && tier.unitPriceMinor > 0;

  const unitMinor = hasDirectTierPrice ? Math.round(tier!.unitPriceMinor!) : regularUnitMinor;
  const subtotalMinor = unitMinor * sel.quantity;
  const pct = hasDirectTierPrice ? 0 : productDiscountPct(product, sel.quantity);
  const totalMinor = Math.round((subtotalMinor * (100 - pct)) / 100);
  const specialDiscountReached =
    product.specialDiscountMinQty != null &&
    product.specialDiscountMinQty > 0 &&
    sel.quantity >= product.specialDiscountMinQty;
  return {
    unitMinor,
    regularUnitMinor: hasDirectTierPrice && regularUnitMinor !== unitMinor ? regularUnitMinor : undefined,
    subtotalMinor,
    discountPct: pct,
    totalMinor,
    specialDiscountReached,
  };
}
