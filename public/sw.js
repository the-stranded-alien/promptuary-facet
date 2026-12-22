// Facet's offline cache. Same-origin GET requests only; nothing leaves the browser.
//  - On install: keeps the pages in /offline.json (the app and the newest editions) and the files they need.
//  - Pages: network first, falling back to the kept copy, so a new edition always shows when you're online.
//  - Hashed build files (/_next/static): cache first; they never change.
//  - Everything else (feeds, search index, icons): network first with the kept copy as a fallback.
// Bump VERSION to drop every old cache on the next visit.
const VERSION = "1.6.0";
const PAGES = `facet-pages-${VERSION}`;
const ASSETS = `facet-assets-${VERSION}`;
const MAX = { [PAGES]: 80, [ASSETS]: 400 };

async function precache() {
  const pages = await caches.open(PAGES);
  const assets = await caches.open(ASSETS);
  const list = await (await fetch("/offline.json", { cache: "no-cache" })).json();
  const files = new Set(["/search-index.json", "/promptuary-mark.svg", "/icon-192.png"]);
  await Promise.all(list.map(async (path) => {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(path);
    await pages.put(path, res.clone());
    // First-visit files load before this worker takes over, so collect them from the page itself.
    for (const m of (await res.text()).matchAll(/\/_next\/static\/[^"'\\\s)?<]+/g)) files.add(m[0]);
  }));
  await Promise.all([...files].map((f) => assets.add(f).catch(() => undefined)));
}

self.addEventListener("install", (event) => event.waitUntil(precache().then(() => self.skipWaiting())));
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith("facet-") && !(key in MAX)) await caches.delete(key);
  await self.clients.claim();
})()));

async function keep(name, request, response) {
  const cache = await caches.open(name);
  await cache.put(request, response);
  const keys = await cache.keys();
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX[name]))) await cache.delete(old);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const hit = await caches.match(request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(request);
      if (res.ok) event.waitUntil(keep(ASSETS, request, res.clone()));
      return res;
    })());
    return;
  }

  const page = request.mode === "navigate";
  event.respondWith((async () => {
    try {
      const res = await fetch(request);
      if (res.ok && !url.search) event.waitUntil(keep(page ? PAGES : ASSETS, url.pathname, res.clone()));
      return res;
    } catch {
      const hit = await caches.match(url.pathname);
      if (hit) return hit;
      // A story that was never opened is still in its edition.
      const story = page && url.pathname.match(/^\/(\d{4}-\d\d-\d\d)\/([^/]+)\/$/);
      if (story && (await caches.match(`/${story[1]}/`))) return Response.redirect(`/${story[1]}/#${story[2]}`);
      return (page && (await caches.match("/"))) || Response.error();
    }
  })());
});
