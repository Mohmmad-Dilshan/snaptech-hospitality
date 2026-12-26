const CLOUDINARY_UPLOAD_SEGMENT = "/image/upload/";
const OPTIMIZATION_TRANSFORM = "f_auto,q_auto,c_limit,w_1200/";

/**
 * Injects Cloudinary auto-format, auto-quality, and max-width CDN transforms
 * so customer QR menus load fast on mobile networks.
 * Safe to call with any URL (leaves non-Cloudinary or already-transformed URLs untouched).
 */
export function buildOptimizedCloudinaryUrl(secureUrl: string): string {
  if (!secureUrl.startsWith("https://res.cloudinary.com/")) {
    return secureUrl;
  }
  const idx = secureUrl.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (idx === -1) {
    return secureUrl;
  }
  const afterUpload = secureUrl.slice(idx + CLOUDINARY_UPLOAD_SEGMENT.length);
  if (afterUpload.startsWith("f_auto,") || afterUpload.startsWith("q_auto,")) {
    return secureUrl;
  }
  return `${secureUrl.slice(0, idx + CLOUDINARY_UPLOAD_SEGMENT.length)}${OPTIMIZATION_TRANSFORM}${afterUpload}`;
}

export function buildTenantMenuFolder(organizationId: string): string {
  const safeOrg = organizationId.replaceAll(/[^a-zA-Z0-9_-]/g, "");
  return `snaptech/menu/${safeOrg || "default"}`;
}
