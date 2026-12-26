import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "crypto";

/**
 * Generates a non-guessable, URL-safe QR token.
 * PRD Rule: QR codes must contain opaque tokens, never sensitive IDs or business data.
 */
export function generateOpaqueQrToken(byteLength = 24): string {
  return randomBytes(byteLength).toString("base64url");
}

/**
 * Hashes a QR token with SHA-256 so lookups never scan raw tokens.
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

function deriveKey(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

/**
 * Encrypts an opaque QR token with AES-256-GCM so authorized business owners
 * can re-view, re-print, and re-download their saved QR codes later without
 * storing plaintext tokens in PostgreSQL.
 */
export function encryptQrToken(token: string, secret: string): string {
  const key = deriveKey(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function decryptQrToken(payload: string, secret: string): string | null {
  try {
    const parts = payload.split(".");
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(tagB64, "base64url");
    const ciphertext = Buffer.from(dataB64, "base64url");
    const key = deriveKey(secret);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plaintext.toString("utf8");
  } catch {
    return null;
  }
}
