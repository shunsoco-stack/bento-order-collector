const cacheName = "boc-offline-v2";
const applicationPage = /^\/(?:orders(?:\/\d{4}-\d{2}-\d{2})?|people|menus|payments|backup|about)?$/;
const dailyOrderPage = /^\/orders\/\d{4}-\d{2}-\d{2}$/;
const dailyShellPath = "/orders/2000-01-01";
const shellPaths = ["/", "/orders", dailyShellPath, "/people", "/menus", "/payments", "/backup", "/about"];
const assetPattern = /(?:src|href)="(\/(?:_next\/static|icons)\/[^"]+|\/icon[^"]*|\/manifest[^"]*)"/g;

async function precachePage(cache, path) {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) {
    if (path === "/") {
      throw new Error("Failed to cache the application shell.");
    }
    return;
  }

  await cache.put(path, response.clone());
  const html = await response.text();
  const assetPaths = new Set();
  for (const match of html.matchAll(assetPattern)) {
    assetPaths.add(match[1]);
  }

  await Promise.all(
    [...assetPaths].map(async (assetPath) => {
      if (await cache.match(assetPath)) {
        return;
      }
      const assetResponse = await fetch(assetPath, { credentials: "same-origin" });
      if (assetResponse.ok) {
        await cache.put(assetPath, assetResponse);
      }
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await precachePage(cache, "/");
      await Promise.all(
        shellPaths.filter((path) => path !== "/").map((path) => precachePage(cache, path)),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("boc-offline-") && key !== cacheName)
            .map((key) => caches.delete(key)),
        ),
      ),
    ]),
  );
});

async function remember(request, response) {
  if (response.ok) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
    } catch {
      // The live response remains available when the cache is full.
    }
  }
  return response;
}

async function offlineNavigation(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  const url = new URL(request.url);
  if (dailyOrderPage.test(url.pathname)) {
    const dailyShell = await caches.match(dailyShellPath);
    if (dailyShell) {
      return dailyShell;
    }
  }

  return (await caches.match("/")) ?? Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && applicationPage.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => remember(request, response))
        .catch(() => offlineNavigation(request)),
    );
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches
        .match(request)
        .then((cached) => cached ?? fetch(request).then((response) => remember(request, response))),
    );
  }
});
