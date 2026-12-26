import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertOrderStatusTransition,
  canTransitionOrderStatus,
  isValidIdempotencyKey,
} from "../src/modules/orders/lifecycle.ts";
import {
  calculateBillTotals,
  splitBillEvenly,
} from "../src/modules/billing/calculator.ts";

describe("order lifecycle state machine", () => {
  it("allows valid forward workflow transitions", () => {
    assert.equal(canTransitionOrderStatus("pending", "confirmed"), true);
    assert.equal(canTransitionOrderStatus("confirmed", "preparing"), true);
    assert.equal(canTransitionOrderStatus("preparing", "ready"), true);
    assert.equal(canTransitionOrderStatus("ready", "served"), true);
    assert.equal(canTransitionOrderStatus("served", "completed"), true);
  });

  it("blocks invalid jumps and reopening terminal orders", () => {
    assert.equal(canTransitionOrderStatus("pending", "completed"), false);
    assert.equal(canTransitionOrderStatus("cancelled", "preparing"), false);
    assert.equal(canTransitionOrderStatus("completed", "cancelled"), false);
    assert.throws(() => assertOrderStatusTransition("pending", "ready"));
  });

  it("validates idempotency keys strictly", () => {
    assert.equal(isValidIdempotencyKey("ord_9f8e7d6c5b4a3210"), true);
    assert.equal(isValidIdempotencyKey("short"), false);
    assert.equal(isValidIdempotencyKey("bad key with spaces!!"), false);
  });
});

describe("billing calculator (integer paise)", () => {
  it("computes discount, service charge, GST, and total accurately", () => {
    const result = calculateBillTotals({
      subtotalMinorUnits: 100000, // Rs 1000.00
      discountMinorUnits: 10000, // Rs 100.00
      serviceChargeBasisPoints: 500, // 5% of 900 = Rs 45.00
      taxRateBasisPoints: 500, // 5% GST of 900 = Rs 45.00
    });

    assert.equal(result.taxableMinorUnits, 90000);
    assert.equal(result.serviceChargeMinorUnits, 4500);
    assert.equal(result.taxMinorUnits, 4500);
    assert.equal(result.totalMinorUnits, 99000);
  });

  it("clamps discount so taxable amount never goes negative", () => {
    const result = calculateBillTotals({
      subtotalMinorUnits: 5000,
      discountMinorUnits: 99999,
      taxRateBasisPoints: 500,
    });
    assert.equal(result.discountMinorUnits, 5000);
    assert.equal(result.taxableMinorUnits, 0);
    assert.equal(result.totalMinorUnits, 0);
  });

  it("splits bill evenly with remainder paise preserved", () => {
    const shares = splitBillEvenly(10000, 3); // Rs 100.00 / 3
    assert.deepEqual(shares, [3334, 3333, 3333]);
    assert.equal(
      shares.reduce((sum, s) => sum + s, 0),
      10000,
    );
  });
});

describe("customer order notes formatter", async () => {
  const { formatCustomerOrderNotes } = await import("../src/modules/orders/customer-notes.ts");

  it("formats QR label, optional name/phone, and kitchen note cleanly", () => {
    assert.equal(
      formatCustomerOrderNotes({
        qrLabel: "Table 04",
        customerName: "Rahul",
        customerPhone: "9876543210",
        notes: "Less spicy",
      }),
      "[Table 04] Rahul · 9876543210 — Less spicy",
    );
    assert.equal(
      formatCustomerOrderNotes({ qrLabel: "Room 202", customerName: "Aman" }),
      "[Room 202] Aman",
    );
    assert.equal(formatCustomerOrderNotes({ qrLabel: "Counter" }), "[Counter]");
  });
});
