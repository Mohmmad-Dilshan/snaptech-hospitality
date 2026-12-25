import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verifies signed payment gateway webhooks (e.g., Razorpay / Cashfree)
 * using HMAC-SHA256 and constant-time comparison.
 * PRD Rule: Never trust payment success without server-verified signed webhooks.
 */
export function computeHmacSha256Hex(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

export function verifyHmacSha256Signature(params: {
  rawBody: string;
  signatureHex: string;
  secret: string;
}): boolean {
  if (!params.secret || !params.signatureHex) {
    return false;
  }
  const expectedHex = computeHmacSha256Hex(params.rawBody, params.secret);
  const actual = Buffer.from(params.signatureHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");

  if (actual.length === 0 || actual.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}
