import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getDefaultManagedPlans,
  mergePlanRowsWithDefaults,
} from "../src/modules/subscriptions/plan-utils.ts";

describe("dynamic subscription plans helper", () => {
  it("returns 4 active default plans when DB rows are empty", () => {
    const plans = mergePlanRowsWithDefaults([]);
    assert.equal(plans.length, 4);
    assert.equal(plans.every((p) => p.isActive), true);
    assert.equal(plans.find((p) => p.code === "starter")?.monthlyPriceMinorUnits, 49900);
  });

  it("overrides default pricing, quotas, active status, and modules from DB rows", () => {
    const plans = mergePlanRowsWithDefaults([
      {
        code: "starter",
        name: "Starter Promo",
        price_minor_units: 29900,
        max_outlets: 2,
        max_staff: 12,
        max_qr_codes: 50,
        is_active: true,
        modules: ["menu", "qr", "orders"],
      },
      {
        code: "business_hotel",
        name: "Hotel Pro",
        price_minor_units: 149900,
        max_outlets: 5,
        max_staff: 50,
        max_qr_codes: 250,
        is_active: false,
        modules: [],
      },
    ]);

    const starter = plans.find((p) => p.code === "starter");
    assert.equal(starter?.name, "Starter Promo");
    assert.equal(starter?.monthlyPriceMinorUnits, 29900);
    assert.equal(starter?.maxQrCodes, 50);
    assert.deepEqual(starter?.modules, ["menu", "qr", "orders"]);

    const hotel = plans.find((p) => p.code === "business_hotel");
    assert.equal(hotel?.isActive, false);
    assert.equal(hotel?.modules.includes("hotel"), true);
  });

  it("matches default definitions count", () => {
    assert.equal(getDefaultManagedPlans().length, 4);
  });
});
