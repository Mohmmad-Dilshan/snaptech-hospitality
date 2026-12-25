import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertGuestRequestTransition,
  canTransitionGuestRequest,
} from "../src/modules/hotel/workflow.ts";

describe("hotel guest request workflow", () => {
  it("allows sequential progression from submitted to completed", () => {
    assert.equal(canTransitionGuestRequest("submitted", "assigned"), true);
    assert.equal(canTransitionGuestRequest("assigned", "in_progress"), true);
    assert.equal(canTransitionGuestRequest("in_progress", "completed"), true);
  });

  it("blocks skipping steps and reopening completed requests", () => {
    assert.equal(canTransitionGuestRequest("submitted", "completed"), false);
    assert.equal(canTransitionGuestRequest("completed", "assigned"), false);
    assert.throws(() => assertGuestRequestTransition("submitted", "in_progress"));
  });
});
