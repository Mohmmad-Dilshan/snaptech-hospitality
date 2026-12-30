const CACHE_NAME = "snaptech-app-icons-v1";
const STATIC_ASSETS = [
  "/snaptech-logo.svg",
  "/icons/business-192.png",
  "/icons/business-512.png",
  "/icons/admin-192.png",
  "/icons/admin-512.png",
];

async function precacheIcons() {
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_ASSETS);
  } catch {
    // Ignore precache failures; icons still load over network.
  }
}

async function cleanupOldCaches() {
  const keys = await caches.keys();
  await Promise.all(
    keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
  );
  await self.clients.claim();
}

async function cacheFirstStatic(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(req, res.clone());
  }
  return res;
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheIcons());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(cleanupOldCaches());
});

// Safe fetch strategy: ONLY cache static app icons/logo.
// Never cache authenticated pages, server actions, or API responses.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStaticIcon =
    url.pathname.startsWith("/icons/") || url.pathname === "/snaptech-logo.svg";

  if (!isStaticIcon) return;

  event.respondWith(cacheFirstStatic(req));
});
