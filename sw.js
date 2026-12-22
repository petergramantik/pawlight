const version = "pawlight-7";
const root = new URL("./", self.location).href;
const files = [
  "./",
  "index.html",
  "app.js",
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
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(files))),
);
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
