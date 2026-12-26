import { createHash } from "node:crypto";

/**
 * Computes Cloudinary's official SHA-1 signature for signed direct uploads.
 * Parameters must be sorted alphabetically by key, joined as key=value with '&',
 * and concatenated with the server-side API secret.
 */
export function signCloudinaryUploadParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const serialized = Object.keys(params)
    .sort((a, b) => a.localeCompare(b))
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return createHash("sha1")
    .update(`${serialized}${apiSecret}`, "utf8")
    .digest("hex");
}
