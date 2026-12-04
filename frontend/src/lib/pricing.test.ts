import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { discountPct, estimate } from "./pricing";

const cards = products.find((p) => p.slug === "business-cards")!;

describe("estimate", () => {
  it("computes unit, discount and total in integer minor units", () => {
    const r = estimate(cards, { sizeId: "std", materialId: "350g", finishId: "matt", quantity: 500 })!;
    expect(r.unitMinor).toBe(2100);
    expect(r.subtotalMinor).toBe(1_050_000);
    expect(r.discountPct).toBe(10);
    expect(r.totalMinor).toBe(945_000);
    expect(Number.isInteger(r.totalMinor)).toBe(true);
  });
  it("rejects unknown options and invalid quantities", () => {
    expect(estimate(cards, { sizeId: "x", materialId: "350g", finishId: "none", quantity: 100 })).toBeNull();
    expect(estimate(cards, { sizeId: "std", materialId: "350g", finishId: "none", quantity: 10 })).toBeNull();
    expect(estimate(cards, { sizeId: "std", materialId: "350g", finishId: "none", quantity: 1.5 })).toBeNull();
    expect(estimate(cards, { sizeId: "std", materialId: "350g", finishId: "none", quantity: 1e9 })).toBeNull();
  });
  it("discount tiers are monotonic", () => {
    const q = [1, 250, 500, 1000, 5000].map(discountPct);
    expect([...q].sort((a, b) => a - b)).toEqual(q);
  });
  it("uses exact priceMinor when a variation specifies a real price", () => {
    const custom = {
      ...cards,
      sizes: [
        { id: "std", label: "Standard", priceMinor: 25000 },
        { id: "lg", label: "Large", priceMinor: 45000 },
      ],
      colors: [{ id: "gold", label: "Gold", addPerUnitMinor: 5000 }],
    };
    const r = estimate(custom, { sizeId: "lg", colorId: "gold", materialId: "350g", finishId: "none", quantity: 100 })!;
    expect(r.unitMinor).toBe(50000);
    expect(r.totalMinor).toBe(5_000_000);
  });
  it("applies direct unitPriceMinor tiers and flags specialDiscountMinQty", () => {
    const custom = {
      ...cards,
      minQty: 1,
      discountTiers: [
        { minQty: 20, unitPriceMinor: 1500 },
        { minQty: 100, unitPriceMinor: 1200 },
      ],
      specialDiscountMinQty: 500,
    };
    const r1 = estimate(custom, { sizeId: "std", materialId: "350g", finishId: "none", quantity: 10 })!;
    expect(r1.unitMinor).toBe(1800);
    expect(r1.specialDiscountReached).toBe(false);

    const r2 = estimate(custom, { sizeId: "std", materialId: "350g", finishId: "none", quantity: 25 })!;
    expect(r2.unitMinor).toBe(1500);
    expect(r2.regularUnitMinor).toBe(1800);
    expect(r2.totalMinor).toBe(37500);
    expect(r2.specialDiscountReached).toBe(false);

    const r3 = estimate(custom, { sizeId: "std", materialId: "350g", finishId: "none", quantity: 500 })!;
    expect(r3.unitMinor).toBe(1200);
    expect(r3.specialDiscountReached).toBe(true);
  });
});
