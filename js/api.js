'use strict';
/* ============================================================================
   api.js — transport REST ke Google Apps Script.
   • POST text/plain (permintaan "sederhana" => TANPA preflight CORS; GAS tidak mendukung OPTIONS)
   • token di BODY, bukan di URL (R8)  • timeout + AbortController  • galat jaringan -> code "NET" (dicoba ulang)
   • permintaan baca identik yang sedang berjalan DIGABUNG (in-flight dedup, gas-scale-turbo)
   ========================================================================== */
const Api = (function () {
  const inflight = {};
  const cfg = function () { return window.APP_CONFIG || {}; };
  const siap = function () { const u = String(cfg().GAS_URL || ''); return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u) || /^http:\/\/localhost:\d+/.test(u); };
  async function kirim(body, timeout) {
    if (!siap()) throw { code: 'CONFIG', message: 'Alamat server (GAS_URL) belum diatur di js/config.js.' };
    const ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, timeout || 30000);
    let teks;
    try {
      const r = await fetch(cfg().GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', credentials: 'omit', signal: ac.signal });
      teks = await r.text();
    } catch (e) { throw { code: 'NET', message: e && e.name === 'AbortError' ? 'Koneksi lambat atau terputus.' : 'Tidak dapat terhubung ke server.' }; }
    finally { clearTimeout(tm); }
    let j;
    try { j = JSON.parse(teks); } catch (e) { throw { code: 'NET', message: 'Server sedang sibuk atau melebihi kuota. Coba lagi sebentar lagi.' }; }   // mis. halaman galat HTML dari Google
    return j;
  }
  async function jalankan(action, data, opts) {
    const j = await kirim({ action: action, token: S.tok, data: data || {} }, opts && opts.timeout);
    if (j && j.tok) { S.tok = j.tok; LS.s('tok', S.tok); }
    if (j && j.success) { S.ms = j.ms; return j.data; }
    const e = { code: (j && j.code) || 'ERR', message: (j && j.message) || 'Gagal memproses.' };
    if (e.code === 'AUTH') onAuthLost(e.message);
    throw e;
  }
  return {
    siap: siap,
    call: function (action, data, opts) {
      if (opts && opts.dedupe) {
        const k = action + '|' + JSON.stringify(data || {});
        if (!inflight[k]) inflight[k] = jalankan(action, data, opts).finally(function () { delete inflight[k]; });
        return inflight[k];
      }
      return jalankan(action, data, opts);
    },
    /** Beberapa aksi BACA dalam satu perjalanan jaringan (hemat kuota eksekusi). */
    batch: async function (calls, opts) {
      const d = await jalankan('batch', { calls: calls }, opts);
      return d.results.map(function (r) { if (r.success) return r.data; const e = { code: r.code, message: r.message }; throw e; });
    }
  };
})();
function call(action, payload, opts) { return Api.call(action, payload, Object.assign({ dedupe: action === 'sync' }, opts || {})); }
