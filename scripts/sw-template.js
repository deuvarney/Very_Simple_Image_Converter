// Built by scripts/build-sw.mjs, which fills in VERSION and FILES
const VERSION = "__VERSION__";
const FILES = __FILES__;

// Every project on a github.io user site shares one origin, so use a prefix
const PREFIX = "image-converter-";
const CACHE = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // Skip the HTTP cache so an old page is never stored as the new version
      cache.addAll(FILES.map((url) => new Request(url, { cache: "reload" }))),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// A new version waits until the page asks for it
self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (!request.url.startsWith(self.registration.scope)) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, {
        ignoreSearch: true,
        ignoreVary: true,
      });
      // A fresh Response has no URL of its own, so workers keep the URL they
      // were requested with, including any parameters in it
      return cached ? new Response(cached.body, cached) : fetch(request);
    }),
  );
});
