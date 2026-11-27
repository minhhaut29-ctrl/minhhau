// Service worker: lưu sẵn toàn bộ ứng dụng để mở được khi mất mạng.
// Mỗi lần sửa mã, tăng PHIEN_BAN để máy người dùng tải bản mới.
const PHIEN_BAN = "chitieu-v2.0.0";
const TEP = [
  "./", "index.html", "style.css", "config.js", "manifest.webmanifest",
  "js/app.js", "js/core.js", "js/store.js", "js/nhapxuat.js",
  "vendor/chart.umd.min.js", "vendor/firebase.js", "vendor/xlsx.full.min.js", "vendor/sql-wasm.js", "vendor/sql-wasm.wasm",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PHIEN_BAN).then((c) => c.addAll(TEP)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ds) => Promise.all(ds.filter((k) => k !== PHIEN_BAN).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/__/")) return;
  // config.js: ưu tiên bản mới trên mạng, mất mạng thì dùng bản đã lưu
  if (url.pathname.endsWith("/config.js")) {
    e.respondWith(fetch(e.request).then((r) => { const b = r.clone(); caches.open(PHIEN_BAN).then((c) => c.put(e.request, b)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() => caches.match("index.html"))));
});
