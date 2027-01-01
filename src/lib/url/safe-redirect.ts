const DEFAULT_SAFE_PATH = "/dashboard";

/**
 * Allows only single-slash relative application paths so auth callbacks
 * can never be abused as open redirects.
 */
export function resolveSafeRedirectPath(
  rawNext: string | null | undefined,
  fallback: string = DEFAULT_SAFE_PATH,
): string {
  const safeFallback =
    fallback.startsWith("/") && !fallback.startsWith("//")
      ? fallback
      : DEFAULT_SAFE_PATH;

  if (!rawNext) return safeFallback;
  const candidate = rawNext.trim();
  if (!candidate.startsWith("/") || candidate.startsWith("//")) {
    return safeFallback;
  }
  if (candidate.includes("\\") || /[\u0000-\u001f\u007f]/.test(candidate)) {
    return safeFallback;
  }
  return candidate;
}

/**
 * Detects Supabase implicit-flow invite/recovery hash fragments so users
 * landing on /login from older emails can be forwarded to /set-password.
 */
export function isPasswordSetupHash(hash: string | null | undefined): boolean {
  if (!hash) return false;
  const trimmed = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!trimmed) return false;
  const params = new URLSearchParams(trimmed);
  const type = params.get("type");
  const hasAccessToken = Boolean(params.get("access_token"));
  return hasAccessToken && (type === "invite" || type === "recovery");
}
