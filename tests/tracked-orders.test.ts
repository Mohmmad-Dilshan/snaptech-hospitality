import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_TRACKED_ORDERS,
  addTrackedOrderNumber,
  parseOrderNumbersQuery,
  parseStoredOrderNumbers,
  summarizeTrackedOrders,
} from "../src/modules/orders/tracked-orders.ts";

describe("tracked orders helpers", () => {
  it("parses JSON list, deduplicates, drops invalid codes, and migrates legacy single key", () => {
    const parsed = parseStoredOrderNumbers(
      JSON.stringify(["ord-ab12", "INVALID", "ORD-AB12", "ORD-CD34"]),
      "ORD-EF56",
    );
    assert.deepEqual(parsed, ["ORD-AB12", "ORD-CD34", "ORD-EF56"]);
  });

  it("recovers legacy single order when JSON list is missing or corrupt", () => {
    assert.deepEqual(parseStoredOrderNumbers(null, "ORD-11AA"), ["ORD-11AA"]);
    assert.deepEqual(parseStoredOrderNumbers("{bad-json", "ORD-22BB"), ["ORD-22BB"]);
  });

  it("prepends newly placed orders without losing previous orders and caps at MAX_TRACKED_ORDERS", () => {
    const existing = Array.from({ length: MAX_TRACKED_ORDERS }, (_, i) =>
      `ORD-${String(i).padStart(4, "0")}`,
    );
    const updated = addTrackedOrderNumber(existing, "ORD-NEW1");
    assert.equal(updated.length, MAX_TRACKED_ORDERS);
    assert.equal(updated[0], "ORD-NEW1");
    assert.equal(updated[1], "ORD-0000");

    const reordered = addTrackedOrderNumber(["ORD-2222", "ORD-1111"], "ord-1111");
    assert.deepEqual(reordered, ["ORD-1111", "ORD-2222"]);
  });

  it("parses comma-separated orderNumbers query safely", () => {
    assert.deepEqual(
      parseOrderNumbersQuery("ord-11aa, bad, ORD-11AA, ORD-22BB"),
      ["ORD-11AA", "ORD-22BB"],
    );
    assert.deepEqual(parseOrderNumbersQuery(""), []);
  });

  it("computes combined totals excluding cancelled orders and tracks unpaid balance", () => {
    const summary = summarizeTrackedOrders([
      { status: "preparing", paymentStatus: "unpaid", totalMinorUnits: 42000 },
      { status: "served", paymentStatus: "paid", totalMinorUnits: 26000 },
      { status: "cancelled", paymentStatus: "unpaid", totalMinorUnits: 99000 },
    ]);
    assert.deepEqual(summary, {
      totalCount: 3,
      activeCount: 1,
      nonCancelledCount: 2,
      combinedTotalMinorUnits: 68000,
      unpaidTotalMinorUnits: 42000,
      hasCancelled: true,
    });
  });
});
