const version = "pawlight-8";
const root = new URL("./", self.location).href;
const files = [
  "./",
  "index.html",
  "app.js",
  "updates.js",
  "guide.js",
  "handbook.js",
  "core.js",
  "style.css",
  "studio.webp",
  "brand/logo.svg",
  "brand/light.svg",
  "brand/pawlight.svg",
  "manifest.webmanifest",
  "icon180.png?v=2",
  "icon192.png?v=2",
  "icon512.png?v=2",
];
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files.map(path => new Request(path, {cache: "reload"})));
    // Versions before 2.2 cannot request activation from their UI.
    const keys = await caches.keys();
    if (keys.some(key => /^pawlight-[1-7]$/.test(key)) &&
        !keys.some(key => key !== version && /^pawlight-(?:[89]|[1-9]\d+)$/.test(key))) {
      await self.skipWaiting();
    }
  })());
});
self.addEventListener("message", event => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (
          (key.startsWith("pawlight-") || key.startsWith("bea-svit-")) &&
          key !== version
        )
          await caches.delete(key);
      }
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(root)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      return (
        (await cache.match(req)) ||
        (await cache.match(req, { ignoreSearch: true })) ||
        fetch(req)
      );
    })(),
  );
});
