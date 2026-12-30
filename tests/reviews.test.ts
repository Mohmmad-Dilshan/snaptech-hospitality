import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  GOOGLE_REVIEW_COMMENT_PREFIX,
  buildReviewDraft,
  formatGoogleReviewComment,
  isSafeGoogleReviewUrl,
  parseFeedbackSource,
} from "../src/modules/reviews/templates.ts";

describe("Google review assistant helpers", () => {
  it("validates http/https Google review URLs safely", () => {
    assert.equal(isSafeGoogleReviewUrl("https://g.page/r/abc123/review"), true);
    assert.equal(isSafeGoogleReviewUrl("https://maps.google.com/?q=Jaipur"), true);
    assert.equal(isSafeGoogleReviewUrl("javascript:alert(1)"), false);
    assert.equal(isSafeGoogleReviewUrl(""), false);
    assert.equal(isSafeGoogleReviewUrl(null), false);
  });

  it("generates distinct natural positive review drafts from selected tags", () => {
    const v0 = buildReviewDraft({
      venueName: "Roast & Crumb",
      rating: 5,
      selectedTagIds: ["taste", "service", "ambience"],
      customNote: "Cold coffee was amazing",
      variant: 0,
    });
    const v1 = buildReviewDraft({
      venueName: "Roast & Crumb",
      rating: 5,
      selectedTagIds: ["taste", "service", "ambience"],
      customNote: "Cold coffee was amazing",
      variant: 1,
    });

    assert.match(v0, /Roast & Crumb/);
    assert.match(v0, /delicious food, quick service, and lovely ambience/);
    assert.match(v0, /Cold coffee was amazing\./);
    assert.notEqual(v0, v1);
  });

  it("generates honest constructive drafts for 1-3 star ratings", () => {
    const draft = buildReviewDraft({
      venueName: "Spice Route",
      rating: 2,
      selectedTagIds: ["wait"],
      customNote: "Took 35 minutes",
      variant: 0,
    });

    assert.match(draft, /Spice Route/);
    assert.match(draft, /waiting time/);
    assert.match(draft, /Took 35 minutes\./);
  });

  it("formats and parses Google review feedback comments cleanly", () => {
    const formatted = formatGoogleReviewComment("Great   coffee\nand warm staff!");
    assert.equal(
      formatted,
      `${GOOGLE_REVIEW_COMMENT_PREFIX}Great coffee and warm staff!`,
    );
    assert.deepEqual(parseFeedbackSource(formatted), {
      source: "google",
      text: "Great coffee and warm staff!",
    });
    assert.deepEqual(parseFeedbackSource("Loved the paneer tikka"), {
      source: "order",
      text: "Loved the paneer tikka",
    });
    assert.equal(formatGoogleReviewComment("a".repeat(600)).length, 500);
  });
});
