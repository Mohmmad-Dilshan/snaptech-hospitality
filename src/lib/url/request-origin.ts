import { getPublicEnv } from "@/config/env";

function trimTrailingSlashes(url: string): string {
  let clean = url.trim();
  while (clean.endsWith("/")) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

/**
 * Resolves the active live origin (custom domain, VPS host, or Vercel URL)
 * without ever leaking http://localhost:3000 in production.
 */
export function resolveLiveOriginFromHeaders(headerStore: Headers): string {
  const configured = trimTrailingSlashes(getPublicEnv().NEXT_PUBLIC_APP_URL);
  const isLocalConfigured =
    configured.includes("localhost") || configured.includes("127.0.0.1");

  if (!isLocalConfigured) {
    return configured;
  }

  const forwardedHost = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  if (
    forwardedHost &&
    !forwardedHost.includes("localhost") &&
    !forwardedHost.includes("127.0.0.1")
  ) {
    const proto = headerStore.get("x-forwarded-proto") ?? "https";
    return trimTrailingSlashes(`${proto}://${forwardedHost}`);
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) {
    return trimTrailingSlashes(`https://${vercelProd}`);
  }

  return configured;
}
