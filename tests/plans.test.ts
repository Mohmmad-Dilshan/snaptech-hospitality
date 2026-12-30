import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeCyclePricing,
  getDefaultManagedPlans,
  mergePlanRowsWithDefaults,
} from "../src/modules/subscriptions/plan-utils.ts";

describe("dynamic subscription plans helper", () => {
  it("returns 4 active default plans when DB rows are empty", () => {
    const plans = mergePlanRowsWithDefaults([]);
    assert.equal(plans.length, 4);
    assert.equal(plans.every((p) => p.isActive), true);
    const starter = plans.find((p) => p.code === "starter");
    assert.equal(starter?.monthlyPriceMinorUnits, 69900);
    assert.equal(starter?.price3mMinorUnits, 150000);
    assert.equal(starter?.trialDays, 30);
  });

  it("overrides default pricing, trial days, bundle cycles, quotas, active status, and modules", () => {
    const plans = mergePlanRowsWithDefaults([
      {
        code: "starter",
        name: "Starter Promo",
        trial_days: 45,
        price_minor_units: 69900,
        price_3m_minor_units: 150000,
        price_6m_minor_units: 279900,
        price_12m_minor_units: 499900,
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
    assert.equal(starter?.trialDays, 45);
    assert.equal(starter?.price3mMinorUnits, 150000);
    assert.equal(starter?.maxQrCodes, 50);
    assert.deepEqual(starter?.modules, ["menu", "qr", "orders"]);

    const hotel = plans.find((p) => p.code === "business_hotel");
    assert.equal(hotel?.isActive, false);
    assert.equal(hotel?.modules.includes("hotel"), true);
  });

  it("computes bundle savings and effective monthly rate accurately", () => {
    const starter = getDefaultManagedPlans().find((p) => p.code === "starter")!;
    const threeMonth = computeCyclePricing(starter, "3m");
    assert.equal(threeMonth.totalMinorUnits, 150000);
    assert.equal(threeMonth.regularMinorUnits, 209700);
    assert.equal(threeMonth.savingsMinorUnits, 59700);
    assert.equal(threeMonth.discountPercent, 28);
    assert.equal(threeMonth.effectiveMonthlyMinorUnits, 50000);
    assert.equal(threeMonth.hasDiscount, true);

    const fallbackZero = computeCyclePricing(
      {
        monthlyPriceMinorUnits: 50000,
        price3mMinorUnits: 0,
        price6mMinorUnits: 0,
        price12mMinorUnits: 0,
      },
      "6m",
    );
    assert.equal(fallbackZero.totalMinorUnits, 300000);
    assert.equal(fallbackZero.hasDiscount, false);
  });

  it("matches default definitions count", () => {
    assert.equal(getDefaultManagedPlans().length, 4);
  });
});
