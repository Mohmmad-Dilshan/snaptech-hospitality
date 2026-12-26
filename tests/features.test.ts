import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_FEATURE_FLAGS,
  PLATFORM_FEATURE_KEYS,
  VALID_PLAN_CODES,
  isValidFeatureKey,
  isValidPlanCode,
  normalizeFeatureFlags,
} from "../src/modules/features/constants.ts";
import { DEFAULT_PLAN_DEFINITIONS } from "../src/modules/subscriptions/entitlements.ts";

describe("Admin-controlled feature flags", () => {
  it("defaults all optional features to OFF (false)", () => {
    for (const key of PLATFORM_FEATURE_KEYS) {
      assert.equal(DEFAULT_FEATURE_FLAGS[key], false);
    }
  });

  it("normalizes DB rows safely and ignores unknown keys", () => {
    const flags = normalizeFeatureFlags([
      { key: "staff_invites", is_enabled: true },
      { key: "online_payments", is_enabled: false },
      { key: "unknown_flag", is_enabled: true },
    ]);

    assert.equal(flags.staff_invites, true);
    assert.equal(flags.online_payments, false);
    assert.equal(flags.venue_settings, false);
    assert.equal(flags.plan_upgrades, false);
    assert.equal("unknown_flag" in flags, false);
  });

  it("returns safe defaults for null or undefined rows", () => {
    assert.deepEqual(normalizeFeatureFlags(null), DEFAULT_FEATURE_FLAGS);
    assert.deepEqual(normalizeFeatureFlags(undefined), DEFAULT_FEATURE_FLAGS);
  });

  it("validates feature keys strictly", () => {
    assert.equal(isValidFeatureKey("venue_settings"), true);
    assert.equal(isValidFeatureKey("random_key"), false);
  });

  it("matches valid plan codes with DEFAULT_PLAN_DEFINITIONS", () => {
    const definedCodes = DEFAULT_PLAN_DEFINITIONS.map((p) => p.code);
    assert.deepEqual([...VALID_PLAN_CODES], definedCodes);
    assert.equal(isValidPlanCode("business_hotel"), true);
    assert.equal(isValidPlanCode("enterprise"), false);
  });
});
