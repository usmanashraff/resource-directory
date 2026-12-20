/*
 * Service worker for the public Resource Directory.
 *
 * What it does:
 *  - Keeps the offline page, with the files it needs, so it can always be shown.
 *  - Serves static files and images from a saved copy while it fetches a fresh
 *    one (stale-while-revalidate).
 *  - Tries the network first for the public pages, keeps the last good copy,
 *    and falls back to that copy and then to the offline page.
 *
 * What it never does: touch /admin, /api (sign-in included) or the router's
 * own data requests, or save any page that is not on the public allowlist.
 * The allowlist is the safeguard: a service worker cannot see cookies, so a
 * page that shows something personal must never be added to it.
 *
 * Change version when this file's behaviour changes, to drop the old copies.
 */
const version = "v1";
const staticCache = `rd-static-${version}`;
const pageCache = `rd-pages-${version}`;
const imageCache = `rd-images-${version}`;
const currentCaches = [staticCache, pageCache, imageCache];

const offlineUrl = "/offline";
const precacheUrls = ["/icons/icon-192.png", "/icons/icon-512.png"];
const maxPages = 20;
const maxImages = 60;

/** Pages that are the same for everyone, so a saved copy is safe to show. */
function isPublicPage(url) {
  return url.pathname === "/" || url.pathname.startsWith("/survey");
}

/** Paths the worker must leave completely alone. */
function isOffLimits(url) {
  const path = url.pathname;

  return (
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path === "/api" ||
    path.startsWith("/api/") ||
    path.startsWith("/_next/data/")
  );
}

function isImage(url) {
  return (
    url.pathname.startsWith("/uploads/") ||
    url.pathname.startsWith("/_next/image") ||
    /\.(?:png|jpe?g|webp|gif|svg|ico)$/i.test(url.pathname)
  );
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    isImage(url)
  );
}

/** One saved copy for each address, ignoring the fragment. */
function pageKey(url) {
  return url.origin + url.pathname + url.search;
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();

  // The oldest were added first.
  await Promise.all(
    keys
      .slice(0, Math.max(0, keys.length - max))
      .map((key) => cache.delete(key)),
  );
}

/** The offline page, plus the scripts, styles and fonts it needs. */
async function precache() {
  const cache = await caches.open(staticCache);
  const response = await fetch(offlineUrl, { cache: "reload" });

  if (!response.ok) throw new Error("The offline page is not available.");

  const html = await response.clone().text();

  await cache.put(offlineUrl, response);

  const assets = new Set(html.match(/\/_next\/static\/[^"'\s\\)]+/g) || []);

  // Fonts are named inside the stylesheets.
  for (const asset of [...assets]) {
    if (!asset.endsWith(".css")) continue;

    try {
      const css = await (await fetch(asset)).text();

      for (const font of css.match(/\/_next\/static\/media\/[^"')\s]+/g) ||
        []) {
        assets.add(font);
      }
    } catch {
      // A missing font only changes how the offline page looks.
    }
  }

  await Promise.all(
    [...assets, ...precacheUrls].map((asset) =>
      cache.add(asset).catch(() => undefined),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Drop the copies of an older version.
      for (const name of await caches.keys()) {
        if (!currentCaches.includes(name)) await caches.delete(name);
      }

      // Belt and braces: nothing off limits should ever be in a cache.
      for (const name of currentCaches) {
        const cache = await caches.open(name);

        for (const request of await cache.keys()) {
          if (isOffLimits(new URL(request.url))) await cache.delete(request);
        }
      }

      await self.clients.claim();
    })(),
  );
});

/** Network first. A saved copy or the offline page only when it fails. */
async function handleNavigation(event, url) {
  const request = event.request;

  try {
    const response = await fetch(request);

    // The server or its gateway is down: treat it like being offline.
    if ([502, 503, 504].includes(response.status)) throw new Error("down");

    if (
      isPublicPage(url) &&
      response.status === 200 &&
      response.type === "basic" &&
      !response.redirected &&
      (response.headers.get("content-type") || "").includes("text/html")
    ) {
      const copy = response.clone();

      event.waitUntil(
        caches
          .open(pageCache)
          .then((cache) => cache.put(pageKey(url), copy))
          .then(() => trim(pageCache, maxPages)),
      );
    }

    return response;
  } catch {
    if (isPublicPage(url)) {
      const saved = await caches.match(pageKey(url), { cacheName: pageCache });

      if (saved) return saved;
    }

    const offline = await caches.match(offlineUrl, {
      cacheName: staticCache,
    });

    return offline || Response.error();
  }
}

/** The saved copy now, and a fresh one fetched for next time. */
async function staleWhileRevalidate(event, cacheName, max) {
  const request = event.request;
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request);

  const fresh = fetch(request)
    .then((response) => {
      if (response.ok && response.type === "basic") {
        const copy = response.clone();

        return cache
          .put(request, copy)
          .then(() => (max ? trim(cacheName, max) : undefined))
          .then(() => response);
      }

      return response;
    })
    .catch(() => null);

  if (saved) {
    event.waitUntil(fresh);

    return saved;
  }

  return (await fresh) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET" || request.headers.has("range")) return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin || isOffLimits(url)) return;

  // The router asks for page data this way when a visitor clicks around. Leave
  // it to the network: if it fails, the browser loads the whole page, and that
  // request comes through here.
  if (
    request.headers.has("rsc") ||
    request.headers.has("next-router-prefetch") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event, url));

    return;
  }

  if (isStaticAsset(url)) {
    const images = isImage(url);

    event.respondWith(
      staleWhileRevalidate(
        event,
        images ? imageCache : staticCache,
        images ? maxImages : 0,
      ),
    );
  }
});
