/* Forever Armory service worker — keep the shell fast, keep character data fresh. */
const SHELL_CACHE = "fa-shell-rebirth-4";
const ASSET_CACHE = "fa-assets-rebirth-4";
const ASSET_LIMIT = 80;
const SHELL_URLS = ["/offline.html", "/manifest.webmanifest", "/icons/rebirth-192.png", "/icons/rebirth-apple.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await cache.addAll(SHELL_URLS);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("fa-") && key !== SHELL_CACHE && key !== ASSET_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isNavigationRequest(request) {
  return request.mode === "navigate" || (request.method === "GET" && request.headers.get("accept")?.includes("text/html"));
}

function shouldBypass(url) {
  // Never cache live app data / auth / server functions — always hit the network.
  if (url.pathname.includes("/_server") || url.pathname.includes("/api/")) return true;
  if (url.searchParams.has("_data")) return true;
  if (url.hostname.includes("supabase") || url.hostname.includes("blizzard") || url.hostname.includes("battle.net")) {
    return true;
  }
  return false;
}

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/assets/") ||
      url.pathname.startsWith("/icons/") ||
      url.pathname === "/favicon.png" ||
      url.pathname === "/manifest.webmanifest")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypass(url)) return;

  if (isNavigationRequest(request)) {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirstAsset(request));
  }
});

async function networkFirstNavigation(request) {
  try {
    const fresh = await fetch(request);
    return fresh;
  } catch {
    const cache = await caches.open(SHELL_CACHE);
    const offline = await cache.match("/offline.html");
    return offline || new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

async function trimAssetCache(cache) {
  const keys = await cache.keys();
  const extra = keys.length - ASSET_LIMIT;
  if (extra <= 0) return;
  await Promise.all(keys.slice(0, extra).map((request) => cache.delete(request)));
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) {
      await cache.put(request, fresh.clone());
      await trimAssetCache(cache);
    }
    return fresh;
  } catch {
    return cached || Response.error();
  }
}

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
