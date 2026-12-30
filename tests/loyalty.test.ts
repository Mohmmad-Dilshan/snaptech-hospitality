import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeLoyaltyProgress,
  normalizePhoneKey,
  resolveMainMenuOrderMode,
} from "../src/modules/crm/loyalty.ts";
import { buildGuestDirectory } from "../src/modules/crm/parse-guests.ts";

describe("loyalty & Instagram bio menu mode helpers", () => {
  it("resolves main menu order mode safely", () => {
    assert.equal(resolveMainMenuOrderMode("takeaway"), "takeaway");
    assert.equal(resolveMainMenuOrderMode("view_only"), "view_only");
    assert.equal(resolveMainMenuOrderMode(null), "view_only");
    assert.equal(resolveMainMenuOrderMode("unknown"), "view_only");
  });

  it("normalizes Indian phone variants into one canonical 10-digit key", () => {
    assert.equal(normalizePhoneKey("+91 98765 43210"), "9876543210");
    assert.equal(normalizePhoneKey("098765-43210"), "9876543210");
    assert.equal(normalizePhoneKey("9876543210"), "9876543210");
    assert.equal(normalizePhoneKey("12345"), "");
  });

  it("computes loyalty progress and free reward unlocks accurately", () => {
    const mid = computeLoyaltyProgress(12, 50, "1 Free Coffee");
    assert.equal(mid.unlocked, false);
    assert.equal(mid.remainingOrders, 38);
    assert.equal(mid.progressPercent, 24);
    assert.equal(mid.rewardsEarned, 0);

    const unlocked = computeLoyaltyProgress(52, 50, "1 Free Coffee");
    assert.equal(unlocked.unlocked, true);
    assert.equal(unlocked.remainingOrders, 0);
    assert.equal(unlocked.progressPercent, 100);
    assert.equal(unlocked.rewardsEarned, 1);
    assert.equal(unlocked.availableRewards, 1);
    assert.equal(unlocked.redeemedCount, 0);

    const redeemed = computeLoyaltyProgress(52, 50, "1 Free Coffee", 1);
    assert.equal(redeemed.unlocked, false);
    assert.equal(redeemed.rewardsEarned, 1);
    assert.equal(redeemed.redeemedCount, 1);
    assert.equal(redeemed.availableRewards, 0);
    assert.equal(redeemed.remainingOrders, 48);
    assert.equal(redeemed.progressPercent, 4);

    const clamped = computeLoyaltyProgress(52, 50, "1 Free Coffee", 5);
    assert.equal(clamped.redeemedCount, 1);
    assert.equal(clamped.availableRewards, 0);

    const double = computeLoyaltyProgress(100, 50, "1 Free Coffee", 1);
    assert.equal(double.rewardsEarned, 2);
    assert.equal(double.availableRewards, 1);
    assert.equal(double.unlocked, true);
  });

  it("merges orders for the same customer across +91 / plain phone formats", () => {
    const guests = buildGuestDirectory([
      {
        totalMinorUnits: 25000,
        status: "served",
        customerNotes: "[Table 1] Rahul · +91 98765 43210",
        createdAt: "2026-12-20T10:00:00Z",
      },
      {
        totalMinorUnits: 30000,
        status: "completed",
        customerNotes: "[Table 3] Rahul · 9876543210",
        createdAt: "2026-12-21T10:00:00Z",
      },
      {
        totalMinorUnits: 99000,
        status: "cancelled",
        customerNotes: "[Table 3] Rahul · 9876543210",
        createdAt: "2026-12-22T10:00:00Z",
      },
    ]);
    assert.equal(guests.length, 1);
    assert.equal(guests[0].visitCount, 2);
    assert.equal(guests[0].totalSpendMinorUnits, 55000);
  });
});
