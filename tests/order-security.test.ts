import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
  clampOrderRateLimit,
  generateTablePin,
  groupUnpaidOrdersByTable,
  normalizeTablePin,
} from "../src/modules/orders/security.ts";

describe("order security & table billing helpers", () => {
  it("normalizes valid 4-digit table PINs and rejects invalid values", () => {
    assert.equal(normalizeTablePin("4829"), "4829");
    assert.equal(normalizeTablePin(" 48 29 "), "4829");
    assert.equal(normalizeTablePin("123"), "");
    assert.equal(normalizeTablePin("12345"), "");
    assert.equal(normalizeTablePin("abcd"), "");
    assert.equal(normalizeTablePin(null), "");
  });

  it("generates a 4-digit PIN in 1000..9999", () => {
    for (let i = 0; i < 20; i += 1) {
      const pin = generateTablePin();
      assert.match(pin, /^\d{4}$/);
      assert.ok(Number(pin) >= 1000 && Number(pin) <= 9999);
    }
  });

  it("clamps per-minute order rate limit safely", () => {
    assert.equal(clampOrderRateLimit(undefined), DEFAULT_ORDER_RATE_LIMIT_PER_MIN);
    assert.equal(clampOrderRateLimit(1), 2);
    assert.equal(clampOrderRateLimit(120), 60);
    assert.equal(clampOrderRateLimit(12.9), 12);
  });

  it("groups unpaid non-cancelled orders by table label for combined billing", () => {
    const groups = groupUnpaidOrdersByTable([
      {
        id: "o1",
        orderNumber: "ORD-111",
        status: "preparing",
        paymentStatus: "unpaid",
        totalMinorUnits: 30000,
        taxMinorUnits: 1500,
        sourceLabel: "Table 1",
        guestName: "Rahul",
        createdAt: "2026-12-30T07:00:00Z",
        items: [{ itemName: "Latte", quantity: 1, lineTotalMinorUnits: 30000 }],
      },
      {
        id: "o2",
        orderNumber: "ORD-222",
        status: "pending",
        paymentStatus: "unpaid",
        totalMinorUnits: 25000,
        taxMinorUnits: 1250,
        sourceLabel: "table 1",
        guestName: "Aman",
        createdAt: "2026-12-30T07:02:00Z",
        items: [{ itemName: "Burger", quantity: 1, lineTotalMinorUnits: 25000 }],
      },
      {
        id: "o3",
        orderNumber: "ORD-333",
        status: "cancelled",
        paymentStatus: "unpaid",
        totalMinorUnits: 90000,
        taxMinorUnits: 4500,
        sourceLabel: "Table 1",
        guestName: "Fake",
        createdAt: "2026-12-30T07:03:00Z",
        items: [],
      },
      {
        id: "o4",
        orderNumber: "ORD-444",
        status: "completed",
        paymentStatus: "paid",
        totalMinorUnits: 18000,
        taxMinorUnits: 900,
        sourceLabel: "Table 1",
        guestName: "Paid",
        createdAt: "2026-12-30T06:50:00Z",
        items: [],
      },
      {
        id: "o5",
        orderNumber: "ORD-555",
        status: "served",
        paymentStatus: "unpaid",
        totalMinorUnits: 45000,
        taxMinorUnits: 2250,
        sourceLabel: "Table 4",
        guestName: "Neha",
        createdAt: "2026-12-30T07:01:00Z",
        items: [],
      },
    ]);

    assert.equal(groups.length, 2);
    assert.equal(groups[0].tableLabel, "Table 1");
    assert.equal(groups[0].orderCount, 2);
    assert.equal(groups[0].totalMinorUnits, 55000);
    assert.deepEqual(groups[0].orderIds, ["o1", "o2"]);
    assert.equal(groups[1].tableLabel, "Table 4");
  });
});
