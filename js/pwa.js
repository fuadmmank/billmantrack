'use strict';
/* pwa.js — pendaftaran Service Worker, pembaruan versi, dan pemasangan ke layar utama (skill gas-pwa-github). */
function toastAct(msg, label, fn) {
  const box = $('#toasts'), d = document.createElement('div'), b = document.createElement('button');
  d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = ic('cloud') + '<span>' + esc(msg) + '</span>';
  b.type = 'button'; b.textContent = label; b.addEventListener('click', function () { d.remove(); fn(); });
  d.appendChild(b);
  const x = document.createElement('button'); x.type = 'button'; x.textContent = 'Nanti'; x.addEventListener('click', function () { d.remove(); }); d.appendChild(x);
  box.appendChild(d);
}
const PWA = (function () {
  let deferred = null;
  const standalone = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; };
  const ios = function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream; };
  function tawarUpdate(w) { toastAct('Versi baru aplikasi tersedia.', 'Muat ulang', function () { w.postMessage({ type: 'SKIP_WAITING' }); }); }
  function mulai() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const punyaKontrol = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('./sw.js').then(function (r) {
        if (r.waiting && navigator.serviceWorker.controller) tawarUpdate(r.waiting);
        r.addEventListener('updatefound', function () { const w = r.installing; if (w) w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) tawarUpdate(w); }); });
        setInterval(function () { r.update().catch(function () {}); }, 3600000);          // cek versi baru tiap jam
      }).catch(function () {});
      let reload = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (reload || !punyaKontrol) return; reload = true; location.reload(); });
    }
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
    window.addEventListener('appinstalled', function () { deferred = null; toast('Aplikasi terpasang di layar utama', 'ok'); });
  }
  async function pasang() {
    if (standalone()) return toast('Aplikasi sudah terpasang dan berjalan mandiri.', 'ok');
    if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; return; }
    if (ios()) return openModal(mHead('Pasang di iPhone/iPad') + '<ol style="margin-left:20px;display:flex;flex-direction:column;gap:8px"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>', { label: 'Pasang di iOS' });
    toast('Gunakan menu browser ▸ "Pasang aplikasi" atau "Tambahkan ke layar utama".');
  }
  return { mulai: mulai, pasang: pasang, standalone: standalone };
})();
