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
