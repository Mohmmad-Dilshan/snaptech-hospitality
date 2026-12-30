import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FREE_WATER_NOTE,
  clampWaterBottlePriceMinorUnits,
  clampWaterQuantity,
  findWaterBottleMenuItem,
  formatWaterServiceNote,
  resolveEffectiveBottlePrice,
  resolveWaterServiceMode,
} from "../src/modules/orders/water-service.ts";

describe("water service helpers", () => {
  it("resolves valid water modes and falls back safely to both", () => {
    assert.equal(resolveWaterServiceMode("free_only"), "free_only");
    assert.equal(resolveWaterServiceMode("paid_only"), "paid_only");
    assert.equal(resolveWaterServiceMode("both"), "both");
    assert.equal(resolveWaterServiceMode("unknown"), "both");
    assert.equal(resolveWaterServiceMode(null), "both");
  });

  it("clamps bottle price and quantity safely", () => {
    assert.equal(clampWaterBottlePriceMinorUnits(-500), 0);
    assert.equal(clampWaterBottlePriceMinorUnits(2000), 2000);
    assert.equal(clampWaterBottlePriceMinorUnits(500000), 100000);
    assert.equal(clampWaterQuantity(0), 1);
    assert.equal(clampWaterQuantity(3), 3);
    assert.equal(clampWaterQuantity(99), 10);
  });

  it("formats clear staff notes for free water and paid bottles", () => {
    assert.equal(formatWaterServiceNote({ kind: "free" }), FREE_WATER_NOTE);
    assert.equal(
      formatWaterServiceNote({
        kind: "bottle",
        quantity: 2,
        bottleLabel: "Bisleri 1L",
        bottlePriceMinorUnits: 2000,
      }),
      "2x Bisleri 1L (₹20 each)",
    );
    assert.equal(
      formatWaterServiceNote({
        kind: "bottle",
        quantity: 1,
        bottlePriceMinorUnits: 0,
      }),
      "1x Packaged Water Bottle (Confirm price)",
    );
  });

  it("matches packaged water menu items without false positives", () => {
    const items = [
      { id: "1", name: "Watermelon Mojito", basePriceMinorUnits: 14900 },
      { id: "2", name: "Bisleri Water Bottle 1L", basePriceMinorUnits: 2500 },
      { id: "3", name: "Cold Coffee", basePriceMinorUnits: 18000 },
    ];
    const matched = findWaterBottleMenuItem(items);
    assert.equal(matched?.id, "2");
    assert.equal(resolveEffectiveBottlePrice(2000, matched?.basePriceMinorUnits), 2500);
    assert.equal(resolveEffectiveBottlePrice(2000, null), 2000);
  });
});
