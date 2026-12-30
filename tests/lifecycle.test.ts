import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeOrgSubscriptionLifecycle,
  computePaidPeriodEnd,
  extendExpiryDate,
} from "../src/modules/subscriptions/lifecycle.ts";

describe("per-business trial and subscription lifecycle", () => {
  const now = new Date("2026-12-30T00:00:00.000Z");

  it("defaults to 30-day free trial calculated from org signup date", () => {
    const tenDaysAgo = new Date("2026-12-20T00:00:00.000Z").toISOString();
    const life = computeOrgSubscriptionLifecycle(tenDaysAgo, null, { now });
    assert.equal(life.state, "trialing");
    assert.equal(life.isPaidActive, false);
    assert.equal(life.isCustom, false);
    assert.equal(life.daysRemaining, 20);
    assert.equal(life.badgeLabel, "Trial · 20d left");
  });

  it("flags expiring soon trials (<= 5 days) and expired trials", () => {
    const twentySevenDaysAgo = new Date("2026-12-03T00:00:00.000Z").toISOString();
    const soon = computeOrgSubscriptionLifecycle(twentySevenDaysAgo, null, { now });
    assert.equal(soon.state, "expiring_soon");
    assert.equal(soon.daysRemaining, 3);
    assert.equal(soon.tone, "warning");

    const fortyDaysAgo = new Date("2026-11-20T00:00:00.000Z").toISOString();
    const expired = computeOrgSubscriptionLifecycle(fortyDaysAgo, null, { now });
    assert.equal(expired.state, "expired");
    assert.equal(expired.daysRemaining, 0);
    assert.equal(expired.daysOverdue, 10);
    assert.equal(expired.tone, "danger");
  });

  it("recognizes explicit active paid subscriptions and stacks extensions cleanly", () => {
    const created = new Date("2026-10-01T00:00:00.000Z").toISOString();
    const endIso = computePaidPeriodEnd("3m", null, false, now);
    const paid = computeOrgSubscriptionLifecycle(
      created,
      { status: "active", currentPeriodEnd: endIso },
      { now },
    );
    assert.equal(paid.state, "active");
    assert.equal(paid.isPaidActive, true);
    assert.equal(paid.daysRemaining, 90);
    assert.equal(paid.badgeLabel, "Paid · 90d left");

    // Extending future date stacks days on top
    const extended = extendExpiryDate(endIso, 30, now);
    const after = computeOrgSubscriptionLifecycle(
      created,
      { status: "active", currentPeriodEnd: extended },
      { now },
    );
    assert.equal(after.daysRemaining, 120);

    // Extending expired date starts from `now`
    const fromExpired = extendExpiryDate("2026-11-01T00:00:00.000Z", 7, now);
    const revived = computeOrgSubscriptionLifecycle(
      created,
      { status: "trialing", trialEndsAt: fromExpired },
      { now },
    );
    assert.equal(revived.daysRemaining, 7);
  });
});
