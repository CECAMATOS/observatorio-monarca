const BASE = new URL("./", self.location.href);
const CACHE = "ceca-monarca-pages-beta-3.6.1-contadores:" + BASE.pathname;
const NOTEBOOK = new URL("cuaderno.html", BASE).href;
const FILES = [
  "index.html",
  "cuaderno.html",
  "manifest.webmanifest",
  "monarca-180-bosque.png",
  "monarca-192-bosque.png",
  "monarca-512-bosque.png",
  "instituciones.png",
].map((f) => new URL(f, BASE).href);
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (k) => k.startsWith("ceca-monarca-pages-") && k.endsWith(":" + BASE.pathname) && k !== CACHE,
          )
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const u = new URL(event.request.url);
  if (event.request.method !== "GET" || u.origin !== BASE.origin || !u.pathname.startsWith(BASE.pathname))
    return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request, { cache: "no-cache" })
        .then((r) => {
          if (!r.ok) throw Error("offline");
          return r;
        })
        .catch(() => caches.open(CACHE).then((c) => c.match(NOTEBOOK))),
    );
    return;
  }
  u.search = "";
  u.hash = "";
  if (FILES.includes(u.href))
    event.respondWith(
      caches
        .open(CACHE)
        .then((c) => c.match(u.href))
        .then((r) => r || fetch(event.request)),
    );
});
