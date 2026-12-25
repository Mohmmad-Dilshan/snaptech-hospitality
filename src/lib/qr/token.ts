import { createHash, randomBytes, timingSafeEqual } from "crypto";

/**
 * Generates a non-guessable, URL-safe QR token.
 * PRD Rule: QR codes must contain opaque tokens, never sensitive IDs or business data.
 */
export function generateOpaqueQrToken(byteLength = 24): string {
  return randomBytes(byteLength).toString("base64url");
}

/**
 * Hashes a QR token with SHA-256 so raw tokens do not need to be stored in plain text.
 */
export function hashQrToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function verifyQrTokenHash(token: string, expectedHexHash: string): boolean {
  const actual = Buffer.from(hashQrToken(token), "hex");
  const expected = Buffer.from(expectedHexHash, "hex");
  if (actual.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}
