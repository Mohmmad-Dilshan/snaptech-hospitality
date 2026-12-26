import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateMenuLineTotal } from "../src/modules/menu/pricing.ts";
import { computeDiscountInfo } from "../src/modules/menu/offers.ts";

describe("menu line pricing (server-side integer paise)", () => {
  it("calculates unit price, add-ons, quantity, and 5% GST accurately", () => {
    const result = calculateMenuLineTotal({
      itemName: "Cappuccino",
      isAvailable: true,
      unitPriceMinorUnits: 18000, // ₹180
      modifierDeltasMinorUnits: [3000], // +₹30 oat milk
      quantity: 2,
      taxRateBasisPoints: 500, // 5%
    });

    assert.equal(result.unitTotalMinorUnits, 21000);
    assert.equal(result.subtotalMinorUnits, 42000);
    assert.equal(result.taxMinorUnits, 2100);
    assert.equal(result.totalMinorUnits, 44100);
  });

  it("rejects unavailable menu items", () => {
    assert.throws(() =>
      calculateMenuLineTotal({
        itemName: "Sold Out Cake",
        isAvailable: false,
        unitPriceMinorUnits: 25000,
        modifierDeltasMinorUnits: [],
        quantity: 1,
        taxRateBasisPoints: 500,
      }),
    );
  });

  it("rejects zero or negative quantities", () => {
    assert.throws(() =>
      calculateMenuLineTotal({
        itemName: "Espresso",
        isAvailable: true,
        unitPriceMinorUnits: 12000,
        modifierDeltasMinorUnits: [],
        quantity: 0,
        taxRateBasisPoints: 500,
      }),
    );
  });
});

describe("menu offer / cut-price discount helper", () => {
  it("computes % OFF and integer paise savings when MRP exceeds offer price", () => {
    const info = computeDiscountInfo(18000, 25000); // ₹180 offer vs ₹250 MRP
    assert.equal(info.hasDiscount, true);
    assert.equal(info.discountPercent, 28);
    assert.equal(info.savingsMinorUnits, 7000);
  });

  it("ignores null, equal, or lower compare-at prices", () => {
    assert.deepEqual(computeDiscountInfo(18000, null), {
      hasDiscount: false,
      discountPercent: 0,
      savingsMinorUnits: 0,
    });
    assert.deepEqual(computeDiscountInfo(18000, 18000), {
      hasDiscount: false,
      discountPercent: 0,
      savingsMinorUnits: 0,
    });
    assert.deepEqual(computeDiscountInfo(18000, 15000), {
      hasDiscount: false,
      discountPercent: 0,
      savingsMinorUnits: 0,
    });
  });
});
