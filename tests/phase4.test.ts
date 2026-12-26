import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeHmacSha256Hex,
  verifyHmacSha256Signature,
} from "../src/lib/payments/webhook.ts";
import { computeSalesSummary } from "../src/modules/analytics/definitions.ts";
import { applyStockMovement, isLowStock } from "../src/modules/inventory/ledger.ts";

describe("payment webhook signature verification", () => {
  it("accepts a valid HMAC-SHA256 signature and rejects tampered payloads", () => {
    const secret = "test_webhook_secret_key_123456";
    const body = JSON.stringify({ event: "payment.captured", amount: 49900 });
    const sig = computeHmacSha256Hex(body, secret);

    assert.equal(
      verifyHmacSha256Signature({ rawBody: body, signatureHex: sig, secret }),
      true,
    );
    assert.equal(
      verifyHmacSha256Signature({
        rawBody: body.replace("49900", "100"),
        signatureHex: sig,
        secret,
      }),
      false,
    );
    assert.equal(
      verifyHmacSha256Signature({
        rawBody: body,
        signatureHex: sig,
        secret: "wrong_secret",
      }),
      false,
    );
  });
});

describe("analytics sales summary", () => {
  it("computes net sales excluding collected taxes", () => {
    const summary = computeSalesSummary({
      grossOrderValueMinorUnits: 100000,
      discountsMinorUnits: 10000,
      taxesMinorUnits: 4500,
      refundsMinorUnits: 5000,
    });
    assert.equal(summary.netSalesMinorUnits, 85000);
    assert.equal(summary.taxesMinorUnits, 4500);
  });
});

describe("inventory ledger", () => {
  it("applies purchases, deductions, reversals and prevents negative stock", () => {
    assert.equal(applyStockMovement(10, 5), 15);
    assert.equal(applyStockMovement(15, -3), 12);
    assert.throws(() => applyStockMovement(2, -5));
  });

  it("flags low-stock items accurately", () => {
    assert.equal(isLowStock(5, 5), true);
    assert.equal(isLowStock(3, 5), true);
    assert.equal(isLowStock(6, 5), false);
  });
});

describe("analytics report helpers", async () => {
  const {
    buildOrdersCsv,
    computeTopDishes,
    filterOrdersByRange,
  } = await import("../src/modules/analytics/report-helpers.ts");

  it("filters orders by range and ranks top dishes accurately", () => {
    const now = Date.parse("2026-12-26T12:00:00Z");
    const orders = [
      {
        id: "o1",
        status: "completed",
        paymentStatus: "paid",
        subtotalMinorUnits: 20000,
        discountMinorUnits: 0,
        taxMinorUnits: 1000,
        totalMinorUnits: 21000,
        createdAt: "2026-12-26T10:00:00Z",
        items: [{ itemName: "Cold Coffee", quantity: 2, lineTotalMinorUnits: 21000 }],
      },
      {
        id: "o2",
        status: "completed",
        paymentStatus: "unpaid",
        subtotalMinorUnits: 30000,
        discountMinorUnits: 0,
        taxMinorUnits: 1500,
        totalMinorUnits: 31500,
        createdAt: "2026-12-10T10:00:00Z",
        items: [
          { itemName: "Cold Coffee", quantity: 1, lineTotalMinorUnits: 10500 },
          { itemName: "Paneer Wrap", quantity: 2, lineTotalMinorUnits: 21000 },
        ],
      },
    ];

    assert.equal(filterOrdersByRange(orders, "today", now).length, 1);
    assert.equal(filterOrdersByRange(orders, "30d", now).length, 2);
    const top = computeTopDishes(orders, 5);
    assert.equal(top[0].itemName, "Cold Coffee");
    assert.equal(top[0].quantity, 3);
    assert.ok(buildOrdersCsv(orders).includes("o1,2026-12-26,completed,paid"));
  });
});

describe("CRM guest directory parser", async () => {
  const { buildGuestDirectory, parseGuestFromNotes } = await import(
    "../src/modules/crm/parse-guests.ts"
  );

  it("extracts guest names/phones from order notes and aggregates visits", () => {
    assert.deepEqual(
      parseGuestFromNotes("[Table 04] Rahul · 9876543210 — Less spicy"),
      { source: "Table 04", name: "Rahul", phone: "9876543210" },
    );

    const directory = buildGuestDirectory([
      {
        totalMinorUnits: 25000,
        status: "completed",
        customerNotes: "[Table 01] Rahul · 9876543210",
        createdAt: "2026-12-20T10:00:00Z",
      },
      {
        totalMinorUnits: 15000,
        status: "completed",
        customerNotes: "[Counter] Rahul · 9876543210 — No ice",
        createdAt: "2026-12-26T10:00:00Z",
      },
      {
        totalMinorUnits: 99999,
        status: "cancelled",
        customerNotes: "[Table 02] Skip · 1111111111",
        createdAt: "2026-12-26T11:00:00Z",
      },
    ]);

    assert.equal(directory.length, 1);
    assert.equal(directory[0].visitCount, 2);
    assert.equal(directory[0].totalSpendMinorUnits, 40000);
  });
});
