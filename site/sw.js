/* BirdsVee service worker (1.0.0-beta, build 16). Rewritten 2 Nov 2026: the original sw.js lived only on the live server.
   Network first for the app files (so updates show at once), cache fallback when offline.
   /api/* (cloud sync) is never cached. */
// CACHE follows the internal build number (APP_BUILD in js/app.js), not the user-facing version. Bump both together on every release.
const CACHE = "fikro-b16";
const SHELL = ["./", "index.html", "css/hark.css", "css/app.css", "js/app.js", "manifest.webmanifest",
  "icons/icon-192-bv.png", "icons/birdsvee.svg", "icons/favicon-32-bv.png", "fonts/Geist-Variable.woff2",
  "privacy", "terms", "delete-account"]; // 14.13 F04: the legal pages work offline too (Pages serves them without .html)

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload", credentials: "include" })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("fikro-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/") || url.pathname.startsWith("/cdn-cgi/")) return; // sync + Access: always live
  // A page of its own (privacy, terms, delete-account) is kept under its own address; every other navigation is the app.
  const page = /\/(privacy|terms|delete-account)(\.html)?$/.exec(url.pathname);
  const key = req.mode === "navigate" ? (page ? page[1] : "./") : req;
  e.respondWith(
    fetch(req).then((res) => {
      // Only keep real app files: a sign-in redirect (Cloudflare Access) must never be cached as the app.
      if (res.ok && res.type === "basic" && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(key, { ignoreSearch: req.mode === "navigate" }).then((r) => r || (page ? null : caches.match("index.html"))).then((r) => r || Response.error()))
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ("focus" in c) return c.focus(); } return self.clients.openWindow ? self.clients.openWindow("./") : null; }));
});
