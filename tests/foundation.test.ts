import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addMinorUnits,
  calculateTaxMinorUnits,
  rupeesToPaise,
  toMinorUnits,
} from "../src/lib/money.ts";
import {
  assertPermission,
  hasPermission,
  ROLE_PERMISSION_MAP,
} from "../src/lib/permissions/rbac.ts";
import {
  decryptQrToken,
  encryptQrToken,
  generateOpaqueQrToken,
  hashQrToken,
  verifyQrTokenHash,
} from "../src/lib/qr/token.ts";
import {
  assertQuota,
  checkQuota,
  DEFAULT_PLAN_DEFINITIONS,
  hasModuleEntitlement,
} from "../src/modules/subscriptions/entitlements.ts";

describe("money helpers (integer paise)", () => {
  it("converts rupees to exact integer paise", () => {
    assert.equal(rupeesToPaise(19.99), 1999);
    assert.equal(rupeesToPaise(0), 0);
  });

  it("adds amounts without floating point drift", () => {
    assert.equal(addMinorUnits(10, 20, 30), 60);
    assert.throws(() => toMinorUnits(12.5));
  });

  it("calculates GST in basis points accurately", () => {
    // 5% GST on Rs 100.00 (10000 paise) = Rs 5.00 (500 paise)
    assert.equal(calculateTaxMinorUnits(10000, 500), 500);
    // 18% GST on Rs 250.00 (25000 paise) = Rs 45.00 (4500 paise)
    assert.equal(calculateTaxMinorUnits(25000, 1800), 4500);
  });
});

describe("RBAC permissions", () => {
  it("restricts kitchen staff from revenue and subscription actions", () => {
    const kitchen = ROLE_PERMISSION_MAP.kitchen;
    assert.equal(hasPermission(kitchen, "kitchen:read"), true);
    assert.equal(hasPermission(kitchen, "analytics:read"), false);
    assert.equal(hasPermission(kitchen, "billing:manage"), false);
    assert.throws(() => assertPermission(kitchen, "subscription:manage"));
  });

  it("prevents admin from transferring organization ownership", () => {
    assert.equal(
      hasPermission(ROLE_PERMISSION_MAP.admin, "organization:ownership_transfer"),
      false,
    );
    assert.equal(
      hasPermission(ROLE_PERMISSION_MAP.owner, "organization:ownership_transfer"),
      true,
    );
  });
});

describe("QR opaque tokens", () => {
  it("generates unique non-guessable tokens and verifies hashes", () => {
    const t1 = generateOpaqueQrToken();
    const t2 = generateOpaqueQrToken();
    assert.notEqual(t1, t2);
    assert.ok(t1.length >= 24);

    const hash = hashQrToken(t1);
    assert.equal(verifyQrTokenHash(t1, hash), true);
    assert.equal(verifyQrTokenHash(t2, hash), false);
  });

  it("encrypts and decrypts opaque QR tokens with AES-256-GCM", () => {
    const token = generateOpaqueQrToken();
    const secret = "test-secret-key-for-unit-test";
    const encrypted = encryptQrToken(token, secret);
    assert.notEqual(encrypted, token);
    assert.equal(decryptQrToken(encrypted, secret), token);
    assert.equal(decryptQrToken(encrypted, "wrong-secret"), null);
  });
});

describe("Wi-Fi QR payloads", async () => {
  const {
    buildWifiQrPayload,
    escapeWifiField,
    isWifiQrPayload,
    parseWifiQrPayload,
  } = await import("../src/lib/qr/wifi.ts");

  it("escapes special characters and round-trips WPA payloads", () => {
    assert.equal(escapeWifiField('A;B:C,D"E\\F'), 'A\\;B\\:C\\,D\\"E\\\\F');
    const payload = buildWifiQrPayload({
      ssid: "Cafe:Guest;5G",
      password: "pass,word\\1",
      security: "WPA",
      hidden: true,
    });
    assert.equal(isWifiQrPayload(payload), true);
    assert.deepEqual(parseWifiQrPayload(payload), {
      ssid: "Cafe:Guest;5G",
      password: "pass,word\\1",
      security: "WPA",
      hidden: true,
    });
  });

  it("omits password field for open networks", () => {
    const payload = buildWifiQrPayload({
      ssid: "LobbyFreeWiFi",
      password: "ignored",
      security: "nopass",
    });
    assert.equal(payload, "WIFI:T:nopass;S:LobbyFreeWiFi;;");
    assert.equal(isWifiQrPayload("https://example.com/customer?token=abc"), false);
  });
});

describe("Subscription entitlements", () => {
  it("unlocks all modules across default plans and enforces custom quotas server-side", () => {
    for (const plan of DEFAULT_PLAN_DEFINITIONS) {
      assert.equal(hasModuleEntitlement(plan, "menu"), true);
      assert.equal(hasModuleEntitlement(plan, "hotel"), true);
    }

    const customLimited = {
      ...DEFAULT_PLAN_DEFINITIONS[0],
      maxOutlets: 1,
      modules: ["menu", "qr"],
    };
    assert.equal(hasModuleEntitlement(customLimited, "menu"), true);
    assert.equal(hasModuleEntitlement(customLimited, "hotel"), false);
    assert.deepEqual(checkQuota(0, customLimited.maxOutlets), { allowed: true, remaining: 1 });
    assert.deepEqual(checkQuota(1, customLimited.maxOutlets), { allowed: false, remaining: 0 });
    assert.throws(() => assertQuota("outlet", 1, customLimited.maxOutlets));
  });
});
