import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCleanMenuPath,
  isValidMenuSlug,
  normalizeMenuSlug,
} from "../src/lib/url/menu-slug.ts";

describe("clean /m/[slug] menu URL helpers", () => {
  it("normalizes and validates safe business slugs", () => {
    assert.equal(normalizeMenuSlug("  Kafe-Bhilwara  "), "kafe-bhilwara");
    assert.equal(isValidMenuSlug("kafe-bhilwara"), true);
    assert.equal(isValidMenuSlug("demo-roast-crumb-cafe"), true);
    assert.equal(isValidMenuSlug("a"), false);
    assert.equal(isValidMenuSlug("-bad"), false);
    assert.equal(isValidMenuSlug("bad-"), false);
    assert.equal(isValidMenuSlug("has space"), false);
    assert.equal(isValidMenuSlug("../admin"), false);
  });

  it("builds safe /m/[slug] paths only for valid slugs", () => {
    assert.equal(buildCleanMenuPath("Kafe-Bhilwara"), "/m/kafe-bhilwara");
    assert.equal(buildCleanMenuPath("invalid/slug"), null);
    assert.equal(buildCleanMenuPath(null), null);
  });
});
