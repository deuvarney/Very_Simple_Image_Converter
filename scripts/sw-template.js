// Built by scripts/build-sw.mjs, which fills in VERSION, FILES and PACKS
const VERSION = "__VERSION__";
/** Saved on the first visit: everything needed to start offline. */
const FILES = __FILES__;
/** Large codecs, saved only once they are first used. */
const PACKS = __PACKS__;

// Every project on a github.io user site shares one origin, so use a prefix
const PREFIX = "image-converter-";
const CACHE = PREFIX + VERSION;
// Survives new versions, so a downloaded codec stays downloaded
const CODECS = PREFIX + "codecs";

const absolute = (url) => new URL(url, self.location).href;
/** Records that a pack has been used, so updates fetch its new files too. */
const marker = (pack) => absolute(`__pack__/${pack}`);

async function savePack(cache, pack) {
  await cache.put(marker(pack), new Response(""));
  for (const url of PACKS[pack]) {
    if (!(await cache.match(absolute(url)))) await cache.add(absolute(url));
  }
}

async function install() {
  const cache = await caches.open(CACHE);
  // Skip the HTTP cache so an old page is never stored as the new version
  await cache.addAll(FILES.map((url) => new Request(url, { cache: "reload" })));

  const codecs = await caches.open(CODECS);
  for (const pack of Object.keys(PACKS)) {
    if (await codecs.match(marker(pack))) await savePack(codecs, pack);
  }
}

async function activate() {
  for (const key of await caches.keys()) {
    const old = key.startsWith(PREFIX) && key !== CACHE && key !== CODECS;
    if (old) await caches.delete(key);
  }

  const codecs = await caches.open(CODECS);
  const current = new Set(
    Object.entries(PACKS).flatMap(([pack, urls]) => [
      marker(pack),
      ...urls.map(absolute),
    ]),
  );
  for (const request of await codecs.keys()) {
    if (!current.has(request.url)) await codecs.delete(request);
  }
  await self.clients.claim();
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));

// A new version waits until the page asks for it
self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

async function respond(request) {
  const options = { ignoreSearch: true, ignoreVary: true };
  const cache = await caches.open(CACHE);
  const codecs = await caches.open(CODECS);
  let response =
    (await cache.match(request, options)) ??
    (await codecs.match(request, options));

  if (!response) {
    response = await fetch(request);
    const url = request.url.split("?")[0];
    const pack = Object.keys(PACKS).find((name) =>
      PACKS[name].some((file) => absolute(file) === url),
    );
    if (pack && response.ok) {
      await codecs.put(url, response.clone());
      await codecs.put(marker(pack), new Response(""));
    }
    return response;
  }
  // A fresh Response has no URL of its own, so workers keep the URL they
  // were requested with, including any parameters in it
  return new Response(response.body, response);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (!request.url.startsWith(self.registration.scope)) return;
  event.respondWith(respond(request));
});
