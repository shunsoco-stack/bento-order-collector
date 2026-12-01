const cacheName = "boc-offline-v1";
const applicationPage = /^\/(?:orders(?:\/\d{4}-\d{2}-\d{2})?|people|menus|payments|backup|about)?$/;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("boc-offline-") && key !== cacheName)
          .map((key) => caches.delete(key)),
      )),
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

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && applicationPage.test(url.pathname)) {
    event.respondWith(
      fetch(request).then((response) => remember(request, response))
        .catch(async () => (await caches.match(request)) ?? Response.error()),
    );
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then((cached) => cached ?? fetch(request).then((response) => remember(request, response))),
    );
  }
});
