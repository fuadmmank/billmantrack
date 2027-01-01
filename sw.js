/* sw.js — Service Worker BillmanTrack PRO.
   • Shell aplikasi di-precache => bisa dibuka TANPA sinyal (data & antrean transaksi ada di localStorage).
   • Tidak pernah mencegat permintaan ke script.google.com / googleusercontent / drive (API & berkas harus selalu langsung ke jaringan).
   • Versi baru TIDAK mengambil alih diam-diam: halaman menawarkan "Muat ulang" (pesan SKIP_WAITING). */
const BUILD = 'f4cba439bc';
const SHELL_CACHE = 'bt-shell-' + BUILD;
const FONT_CACHE = 'bt-fonts-v1';
const CDN_CACHE = 'bt-cdn-v1';
const SHELL = ['./', './index.html', './css/style.css', './js/config.js', './js/api.js', './js/core.js', './js/billman.js', './js/admin.js', './js/notif.js', './js/pwa.js', './js/app.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];

self.addEventListener('install', function (e) { e.waitUntil(caches.open(SHELL_CACHE).then(function (c) { return c.addAll(SHELL); })); });
self.addEventListener('message', function (e) { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) { return k.indexOf('bt-shell-') === 0 && k !== SHELL_CACHE; }).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});
async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName), hit = await cache.match(req);
  const net = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) cache.put(req, r.clone()); return r; }).catch(function () { return hit; });
  return hit || net;
}
async function networkFirst(req, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const r = await Promise.race([fetch(req), new Promise(function (_, rej) { setTimeout(rej, timeoutMs || 4000); })]);
    if (r && r.ok) cache.put(req, r.clone());
    return r;
  } catch (e) { return (await cache.match(req)) || (await cache.match('./index.html')); }
}
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/(^|\.)script\.google\.com$|googleusercontent\.com$|(^|\.)drive\.google\.com$|(^|\.)docs\.google\.com$/.test(u.hostname)) return;   // jangan pernah dicegat
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(staleWhileRevalidate(req, FONT_CACHE)); return; }
  if (u.hostname === 'cdnjs.cloudflare.com') { e.respondWith(caches.open(CDN_CACHE).then(function (c) { return c.match(req).then(function (h) { return h || fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; }); }); })); return; }
  if (u.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(new Request('./index.html'), SHELL_CACHE, 3500)); return; }
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(networkFirst(req, SHELL_CACHE, 3000)); return; }   // URL API boleh berubah tanpa menunggu versi baru
  e.respondWith(staleWhileRevalidate(req, SHELL_CACHE));
});
