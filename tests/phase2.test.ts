import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateMenuLineTotal } from "../src/modules/menu/pricing.ts";

describe("menu line pricing (server-side integer paise)", () => {
  it("calculates unit price, add-ons, quantity, and 5% GST accurately", () => {
    // Base coffee Rs 180.00 (18000) + Almond milk Rs 40.00 (4000) = Rs 220.00 (22000)
    // Quantity 2 => Subtotal Rs 440.00 (44000), 5% GST => Rs 22.00 (2200), Total => Rs 462.00 (46200)
    const result = calculateMenuLineTotal({
      itemName: "Latte",
      isAvailable: true,
      unitPriceMinorUnits: 18000,
      modifierDeltasMinorUnits: [4000],
      quantity: 2,
      taxRateBasisPoints: 500,
    });

    assert.equal(result.unitTotalMinorUnits, 22000);
    assert.equal(result.subtotalMinorUnits, 44000);
    assert.equal(result.taxMinorUnits, 2200);
    assert.equal(result.totalMinorUnits, 46200);
  });

  it("rejects unavailable menu items", () => {
    assert.throws(() =>
      calculateMenuLineTotal({
        itemName: "Seasonal Cake",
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
