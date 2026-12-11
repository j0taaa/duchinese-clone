const CACHE_NAME = "hanzilane-static-v3";
const OFFLINE_PAGE = "/offline";
const STATIC_ASSETS = [
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon.png",
];

async function precache() {
  const offlineRequest = new Request(OFFLINE_PAGE, {
    cache: "reload",
    credentials: "omit",
  });
  const offline = await fetch(offlineRequest);
  if (!offline.ok || offline.redirected) {
    throw new Error("Could not precache the offline page.");
  }

  // Include the styles linked by the offline page even on the first visit.
  const html = await offline.clone().text();
  const styles = Array.from(
    html.matchAll(/href="(\/_next\/static\/[^"]+\.css)"/g),
    ([, url]) => url,
  );
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(
    [...new Set([...STATIC_ASSETS, ...styles])].map(
      (url) => new Request(url, { cache: "reload", credentials: "omit" }),
    ),
  );
  await cache.put(offlineRequest, offline);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys
          .filter((key) => key.startsWith("hanzilane-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        return (await caches.match(OFFLINE_PAGE, { cacheName: CACHE_NAME })) ?? Response.error();
      }),
    );
    return;
  }

  if (
    STATIC_ASSETS.includes(url.pathname) ||
    (request.destination === "style" && url.pathname.startsWith("/_next/static/"))
  ) {
    event.respondWith(
      caches.match(request, { cacheName: CACHE_NAME }).then((cached) => cached ?? fetch(request)),
    );
  }
});
