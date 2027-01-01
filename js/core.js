'use strict';
/* ============================================================================
   BillmanTrack PRO v2 — inti klien (frontend statis PWA, GitHub Pages).
   Backend = REST API Google Apps Script (lihat api.js). Prinsip gas-scale-turbo / gas-pwa-github:
   1) seluruh tampilan dirender di klien dari memori (pindah menu = 0 ms, tanpa google.script.run)
   2) Optimistic UI + localStorage: transaksi langsung tampil, dikirim di latar belakang lewat antrean
   3) sinkronisasi berbasis revisi per tabel (sync murah; hanya tabel yang berubah yang diunduh)
   4) satu panggilan komposit per transaksi (kunjungan+pembayaran+invoice+tugas+log)
   ========================================================================== */
const PK = { Users: 'user_id', Pelanggan: 'id_pelanggan', Tagihan: 'tagihan_id', Tugas: 'tugas_id', Kunjungan: 'kunjungan_id', Pembayaran: 'bayar_id', Talangan: 'talangan_id', Cicilan_Talangan: 'cicilan_id', Invoice: 'no_invoice', Log_Aktivitas: 'log_id' };
const TBL = Object.keys(PK);
const S = { lastActive: Date.now(), ms: 0, tok: null, me: null, cfg: { APP_NAME: 'BillmanTrack' }, stats: {}, revs: {}, t: {}, ix: {}, off: 0, view: 'login', params: {}, stack: [], ui: {}, form: null, outbox: [], failed: [], online: navigator.onLine !== false, loaded: false, syncing: false, flushing: false, pdf: {}, pinBawaan: false, cache: {}, lastSync: 0 };
TBL.forEach(function (n) { S.t[n] = []; });

/* ----------------------------- utilitas umum ----------------------------- */
const $ = function (s, r) { return (r || document).querySelector(s); };
const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
const rp = function (n) { return 'Rp ' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
const ic = function (n, c) { return '<svg class="i ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
const p2 = function (n) { return String(n).padStart(2, '0'); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const nowMs = function () { return Date.now() + S.off; };
const wibD = function (ms) { return new Date(ms + 7 * 3600000); };
const ymd = function (ms) { const d = wibD(ms); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
const todayS = function () { return ymd(nowMs()); };
const nowS = function () { const d = wibD(nowMs()); return ymd(nowMs()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()); };
const parseWib = function (s) { const m = String(s).match(/(\d+)-(\d+)-(\d+) (\d+):(\d+):(\d+)/); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) - 7 * 3600000 : Date.now(); };
const addD = function (s, n) { const a = s.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
const tgl = function (s) { if (!s) return '-'; const a = String(s).slice(0, 10).split('-'); return (+a[2]) + ' ' + MON[a[1] - 1] + ' ' + a[0]; };
const jam = function (s) { return String(s).slice(11, 16); };
const tglJam = function (s) { return tgl(s) + ', ' + jam(s) + ' WIB'; };
const perLbl = function (p) { const a = String(p).split('-'); return MON[a[1] - 1] + ' ' + a[0]; };
const newReq = function () { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };
const debounce = function (f, ms) { let t; return function () { const a = arguments; clearTimeout(t); t = setTimeout(function () { f.apply(null, a); }, ms); }; };
const norm = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
const normHp = function (v) { let s = String(v || '').replace(/[^\d+]/g, ''); if (s.indexOf('+62') === 0) s = '0' + s.slice(3); else if (s.indexOf('62') === 0 && s.length >= 11) s = '0' + s.slice(2); return s; };
const isAdmin = function () { return S.me && S.me.peran === 'Admin'; };
const waLink = function (hp, txt) { const n = normHp(hp).replace(/^0/, '62'); return 'https://wa.me/' + n + '?text=' + encodeURIComponent(txt); };
const LS = {
  g: function (k) { try { return JSON.parse(localStorage.getItem('bt:' + k)); } catch (e) { return null; } },
  s: function (k, v) { try { localStorage.setItem('bt:' + k, typeof v === 'string' && k === 'data' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } },
  d: function (k) { try { localStorage.removeItem('bt:' + k); } catch (e) {} }
};

/* --------------------------------- data ---------------------------------- */
function toObjs(t) { return t.r.map(function (r) { const o = {}; for (let i = 0; i < t.h.length; i++) o[t.h[i]] = r[i]; return o; }); }
function ingest(tables) { Object.keys(tables).forEach(function (n) { if (S.t[n]) S.t[n] = toObjs(tables[n]); }); reindex(); }
const isOpen = function (t) { return t.sisa > 0 && (t.status === 'Belum Dibayar' || t.status === 'Sebagian'); };
const talAktif = function (t) { return t.sisa > 0 && (t.status === 'Belum Lunas' || t.status === 'Cicil'); };
function reindex() {
  const ix = { pel: {}, tagBy: {}, tagId: {}, tug: {}, tal: {}, inv: {}, user: {}, kj: {}, talByPel: {}, janji: {}, tugByPel: {} };
  S.t.Pelanggan.forEach(function (p) { ix.pel[p.id_pelanggan] = p; });
  S.t.Tagihan.forEach(function (t) { ix.tagId[t.tagihan_id] = t; (ix.tagBy[t.id_pelanggan] = ix.tagBy[t.id_pelanggan] || []).push(t); });
  Object.keys(ix.tagBy).forEach(function (k) { ix.tagBy[k].sort(function (a, b) { return a.periode < b.periode ? -1 : 1; }); });
  S.t.Kunjungan.forEach(function (k) { const c = ix.kj[k.tugas_id]; if (!c || k.waktu >= c.waktu) ix.kj[k.tugas_id] = k; });
  const today = todayS();
  S.t.Tugas.forEach(function (t) {
    ix.tug[t.tugas_id] = t; (ix.tugByPel[t.id_pelanggan] = ix.tugByPel[t.id_pelanggan] || []).push(t);
    if (t.status_kunjungan === 'Janji Bayar') { const k = ix.kj[t.tugas_id]; if (k && k.tanggal_janji >= today) ix.janji[t.id_pelanggan] = k.tanggal_janji; }
  });
  S.t.Talangan.forEach(function (t) { ix.tal[t.talangan_id] = t; const tg = ix.tagId[t.tagihan_id]; if (tg) (ix.talByPel[tg.id_pelanggan] = ix.talByPel[tg.id_pelanggan] || []).push(t); });
  S.t.Invoice.forEach(function (i) { ix.inv[i.no_invoice] = i; });
  S.t.Users.forEach(function (u) { ix.user[u.user_id] = u; });
  S.ix = ix; S.cache = {};
}
const openTag = function (id) { return (S.ix.tagBy[id] || []).filter(isOpen); };
const sisaP = function (id) { return openTag(id).reduce(function (a, t) { return a + t.sisa; }, 0); };
function statusPel(p) {
  const id = p.id_pelanggan, op = openTag(id);
  if (op.length) { if (S.ix.janji[id]) return 'Janji Bayar'; const cm = todayS().slice(0, 7); return op.some(function (t) { return t.periode < cm; }) ? 'Menunggak' : 'Belum Dibayar'; }
  if ((S.ix.talByPel[id] || []).some(talAktif)) return 'Ditalangi';
  return 'Lunas';
}
const BD = { 'Lunas': ['lunas', 'check-circle'], 'Tertagih': ['tertagih', 'check-circle'], 'Menunggak': ['menunggak', 'alert'], 'Ditalangi': ['ditalangi', 'wallet'], 'Janji Bayar': ['janji', 'clock'], 'Belum Dikunjungi': ['belum', 'circle'], 'Belum Dibayar': ['belum', 'circle'], 'Rumah Kosong': ['kosong', 'home-off'], 'Sebagian': ['ditalangi', 'clock'], 'Belum Lunas': ['ditalangi', 'clock'], 'Cicil': ['janji', 'clock'], 'Batal': ['batal', 'x'], 'Terbit': ['terbit', 'check-circle'], 'Berhasil': ['berhasil', 'check-circle'] };
const badge = function (s) { const b = BD[s] || ['belum', 'circle']; return '<span class="badge s-' + b[0] + '">' + ic(b[1]) + esc(s) + '</span>'; };
const userName = function (id) { const u = S.ix.user[id]; return u ? u.nama : (S.me && S.me.user_id === id ? S.me.nama : '—'); };
const validInv = function () { return S.t.Invoice.filter(function (i) { return i.status === 'Terbit'; }); };
const invSnap = function (i) { try { return JSON.parse(i.snapshot || '{}'); } catch (e) { return {}; } };
function sumInv(from, to, bid) { return validInv().filter(function (i) { const d = i.waktu.slice(0, 10); return d >= from && d <= to && (!bid || i.billman_id === bid); }); }
const sum = function (a, f) { return a.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); };

function dropTmp(rq) { TBL.forEach(function (n) { S.t[n] = S.t[n].filter(function (o) { return o._req !== rq; }); }); }
function applyDelta(d) {
  if (!d) return;
  Object.keys(d.delta || {}).forEach(function (n) {
    if (!S.t[n] || (n === 'Log_Aktivitas' && !isAdmin())) return;
    const arr = S.t[n], pk = PK[n], pos = {};
    arr.forEach(function (o, i) { pos[o[pk]] = i; });
    d.delta[n].forEach(function (row) { if (pos[row[pk]] !== undefined) Object.assign(arr[pos[row[pk]]], row); else { arr.push(row); pos[row[pk]] = arr.length - 1; } });
  });
  if (d.revs && d.prevRevs) Object.keys(d.revs).forEach(function (n) { if ((S.revs[n] || 0) === (d.prevRevs[n] || 0)) S.revs[n] = d.revs[n]; });
  reindex(); persist();
}
const persist = debounce(function () {
  if (!S.me) return;
  const s = JSON.stringify({ u: S.me.user_id, revs: S.revs, cfg: S.cfg, stats: S.stats, off: S.off, t: S.t });
  if (s.length < 3800000) LS.s('data', s); else LS.d('data');
}, 500);

/* ------------------------ efek optimistik + antrean ---------------------- */
function allocate(list, nom) { const out = []; let rest = nom; for (let i = 0; i < list.length && rest > 0; i++) { const a = Math.min(rest, list[i].sisa); out.push({ t: list[i], a: a }); rest -= a; } return out; }
function periodeTxt(list) {
  const ps = Array.from(new Set(list)).sort();
  if (!ps.length) return '-';
  const pm = ps.map(function (p) { const a = p.split('-'); return { y: +a[0], m: +a[1] }; });
  if (pm.length === 1) return MON[pm[0].m - 1] + ' ' + pm[0].y;
  let consec = true;
  for (let i = 1; i < pm.length; i++) if ((pm[i].y * 12 + pm[i].m) - (pm[i - 1].y * 12 + pm[i - 1].m) !== 1) consec = false;
  const a = pm[0], b = pm[pm.length - 1];
  if (consec) return (a.y === b.y ? MON[a.m - 1] : MON[a.m - 1] + ' ' + a.y) + '–' + MON[b.m - 1] + ' ' + b.y;
  return pm.map(function (x) { return MON[x.m - 1] + ' ' + x.y; }).join(', ');
}
function tmpInv(rq, jenis, pel, nominal, x) {
  const w = nowS();
  return { no_invoice: 'TMP-' + rq, jenis_transaksi: jenis, transaksi_id: '', status: 'Terbit', pdf_url: '', waktu: w, id_pelanggan: pel.id_pelanggan, billman_id: S.me.user_id, nominal: nominal, req_id: rq, _req: rq, _tmp: 1,
    snapshot: JSON.stringify(Object.assign({ nama: pel.nama, id_pelanggan: pel.id_pelanggan, alamat: pel.alamat, rbm: pel.rbm, tarif: pel.tarif, daya: pel.daya, petugas: S.me.nama, waktu: w, jenis: jenis, nominal: nominal }, x)) };
}
/** Menerapkan hasil yang DIPERKIRAKAN ke memori agar UI langsung berubah. Server tetap otoritatif (delta menggantikan baris sementara). */
function optApply(act, p) {
  const undo = { tag: {}, tug: {}, tal: {} }, rq = p.reqId, today = todayS(), now = nowS();
  const keepT = function (t) { if (!(t.tagihan_id in undo.tag)) undo.tag[t.tagihan_id] = Object.assign({}, t); };
  const keepG = function (t) { if (!(t.tugas_id in undo.tug)) undo.tug[t.tugas_id] = Object.assign({}, t); };
  const keepL = function (t) { if (!(t.talangan_id in undo.tal)) undo.tal[t.talangan_id] = Object.assign({}, t); };
  const add = function (n, o) { o._req = rq; o._tmp = 1; S.t[n].push(o); return o; };
  const talangan = function (pel) {
    const open = openTag(pel.id_pelanggan); let rest = p.nominal;
    allocate(open, p.nominal).forEach(function (x, i) {
      keepT(x.t); x.t.sisa -= x.a; x.t.status = x.t.sisa === 0 ? 'Ditalangi' : 'Sebagian';
      add('Talangan', { talangan_id: 'TMP-T' + i + rq, tagihan_id: x.t.tagihan_id, sumber_dana: p.sumber, billman_id: pel.billman_id || S.me.user_id, nominal: x.a, tanggal: p.tanggal || today, jatuh_tempo: p.jatuhTempo, sisa: x.a, status: 'Belum Lunas', catatan: p.catatan || '', req_id: rq });
    });
  };
  if (act === 'kunjungan') {
    const pel = S.ix.pel[p.idPelanggan]; let tg = p.tugasId ? S.ix.tug[p.tugasId] : S.t.Tugas.filter(function (t) { return t.id_pelanggan === pel.id_pelanggan && t.tanggal === today && t.billman_id === pel.billman_id; })[0];
    let st;
    if (p.hasil === 'Dibayar') {
      const open = openTag(pel.id_pelanggan), total = sum(open, function (t) { return t.sisa; }), parts = allocate(open, p.nominal);
      parts.forEach(function (x, i) { keepT(x.t); x.t.sisa -= x.a; x.t.status = x.t.sisa === 0 ? 'Lunas' : 'Sebagian'; add('Pembayaran', { bayar_id: 'TMP-P' + i + rq, tagihan_id: x.t.tagihan_id, nominal: x.a, metode: p.metode, waktu: now, billman_id: S.me.user_id, bukti_url: '', status: 'Berhasil', req_id: rq }); });
      const sisaS = total - p.nominal;
      S.t.Invoice.push(tmpInv(rq, 'Pembayaran', pel, p.nominal, { periode: periodeTxt(parts.map(function (x) { return x.t.periode; })), metode: p.metode, sisa: sisaS, status: sisaS === 0 ? 'Lunas' : 'Tertagih Sebagian' }));
      st = sisaS === 0 ? 'Lunas' : 'Tertagih';
    } else if (p.hasil === 'Ditalangi') { talangan(pel); st = 'Ditalangi'; }
    else st = p.hasil === 'Janji Bayar' ? 'Janji Bayar' : (p.hasil === 'Menunggak' ? 'Menunggak' : 'Rumah Kosong');
    if (tg) { keepG(tg); tg.status_kunjungan = st; }
    else { undo.tug['TMP-G' + rq] = null; tg = add('Tugas', { tugas_id: 'TMP-G' + rq, tanggal: today, id_pelanggan: pel.id_pelanggan, billman_id: pel.billman_id || S.me.user_id, status_kunjungan: st, prioritas: openTag(pel.id_pelanggan).length }); }
    add('Kunjungan', { kunjungan_id: 'TMP-K' + rq, tugas_id: tg.tugas_id, waktu: now, hasil: p.hasil, catatan: p.catatan || '', tanggal_janji: p.tanggalJanji || '', foto_url: '', req_id: rq });
  } else if (act === 'talangan') { talangan(S.ix.pel[p.idPelanggan]); }
  else if (act === 'cicilan') {
    const tl = S.ix.tal[p.talanganId], tg = S.ix.tagId[tl.tagihan_id], pel = S.ix.pel[tg.id_pelanggan];
    keepL(tl); tl.sisa -= p.nominal; tl.status = tl.sisa === 0 ? 'Lunas' : 'Cicil';
    if (tl.sisa === 0 && tg.status === 'Ditalangi') { keepT(tg); tg.status = 'Lunas'; }
    add('Cicilan_Talangan', { cicilan_id: 'TMP-C' + rq, talangan_id: tl.talangan_id, nominal: p.nominal, metode: p.metode, tanggal: now, diterima_oleh: S.me.user_id, status: 'Berhasil', req_id: rq });
    S.t.Invoice.push(tmpInv(rq, 'Cicilan Talangan', pel, p.nominal, { periode: periodeTxt([tg.periode]), metode: p.metode, sisa: tl.sisa, status: tl.sisa === 0 ? 'Talangan Lunas' : 'Cicil Talangan' }));
  }
  reindex();
  return undo;
}
function rollback(it) {
  const u = it.undo; dropTmp(it.payload.reqId);
  if (u) {
    Object.keys(u.tag).forEach(function (id) { if (S.ix.tagId[id] && u.tag[id]) Object.assign(S.ix.tagId[id], u.tag[id]); });
    Object.keys(u.tug).forEach(function (id) { if (S.ix.tug[id] && u.tug[id]) Object.assign(S.ix.tug[id], u.tug[id]); });
    Object.keys(u.tal).forEach(function (id) { if (S.ix.tal[id] && u.tal[id]) Object.assign(S.ix.tal[id], u.tal[id]); });
  }
  reindex(); persist();
}
function saveOutbox() { LS.s('outbox', S.outbox); }
function enqueue(action, payload, undo) {
  const it = { id: payload.reqId, action: action, payload: payload, undo: undo || null, ts: Date.now(), tries: 0 };
  S.outbox.push(it); saveOutbox(); persist(); updateNet(); flush(); return it;
}
let retryT = null;
function flushLater(ms) { clearTimeout(retryT); retryT = setTimeout(flush, ms); }
async function flush() {
  if (S.flushing || !S.outbox.length || !S.tok) return;
  if (!S.online) { updateNet(); return; }
  S.flushing = true; updateNet();
  try {
    while (S.outbox.length) {
      const it = S.outbox[0];
      try {
        const r = await call(it.action, it.payload, { timeout: 45000 });
        S.outbox.shift(); saveOutbox();
        if (it.action !== 'foto') dropTmp(it.payload.reqId);
        applyDelta(r);
        if (it.action !== 'foto' && V[S.view] && V[S.view].live !== false) render(true);
        if (it.action === 'kunjungan' || it.action === 'cicilan') { if (S.view === 'bukti' && S.params.req === it.payload.reqId) render(true); prefetchPdf(it.payload.reqId); }
      } catch (e) {
        if (e.code === 'NET' || e.code === 'BUSY' || e.code === 'RETRY') { it.tries++; saveOutbox(); flushLater(Math.min(30000, 2500 * it.tries)); break; }
        if (e.code === 'AUTH') break;
        S.outbox.shift(); saveOutbox();
        if (it.action !== 'foto') rollback(it);
        S.failed.push({ id: it.id, action: it.action, payload: it.payload, message: e.message, ts: Date.now() }); LS.s('failed', S.failed.slice(-20));
        toast('Transaksi tidak tersimpan: ' + e.message, 'err', { sticky: true });
        render(true);
      }
    }
  } finally { S.flushing = false; updateNet(); }
}
async function doSync(full) {
  if (S.syncing || !S.tok || !S.online || S.outbox.length || S.flushing) return;
  S.syncing = true; updateNet();
  try {
    const r = await call('sync', { revs: S.revs, full: !!full || !S.loaded }, { timeout: 40000 });
    if (S.outbox.length || S.flushing) return;
    S.off = parseWib(r.now) - Date.now(); S.lastSync = Date.now(); S.winStart = r.winStart; S.me = Object.assign(S.me, r.me); LS.s('me', S.me);
    if (r.unchanged) { if (!S.loaded) { S.loaded = true; render(true); } return; }
    ingest(r.tables); S.revs = r.revs;
    if (r.config) S.cfg = r.config; if (r.stats) S.stats = r.stats;
    S.loaded = true; persist(); applyBrand(); softRender();
  } catch (e) { /* diam: akan dicoba lagi pada siklus berikutnya */ }
  finally { S.syncing = false; updateNet(); }
}
function softRender() { if (V[S.view] && V[S.view].live !== false && !$('.ov')) render(true); }

/* ---------------------------- status jaringan ---------------------------- */
function updateNet() {
  const el = $('#net'); if (!el) return;
  const n = S.outbox.length;
  if (!S.online) el.innerHTML = '<div class="netbar" role="alert">' + ic('wifi-off', 'sm') + 'Tidak ada sinyal. ' + (n ? n + ' transaksi tersimpan di ponsel dan' : 'Perubahan akan') + ' dikirim otomatis saat sinyal kembali.</div>';
  else if (n) el.innerHTML = '<div class="netbar sync">' + ic('cloud', 'sm') + 'Mengirim ' + n + ' transaksi…</div>';
  else el.innerHTML = '';
}

/* --------------------------- toast & modal ------------------------------- */
function toast(msg, type, o) {
  o = o || {};
  const box = $('#toasts'), d = document.createElement('div');
  d.className = 'toast ' + (type || ''); d.setAttribute('role', type === 'err' ? 'alert' : 'status');
  d.innerHTML = ic(type === 'err' ? 'alert' : 'check-circle') + '<span>' + esc(msg) + '</span>' + (o.sticky ? '<button type="button" data-act="toastx">Tutup</button>' : '');
  box.appendChild(d);
  if (!o.sticky) setTimeout(function () { d.remove(); }, o.ms || 3800);
}
let lastFocus = null;
function openModal(html, o) {
  closeModal(true); o = o || {}; lastFocus = document.activeElement;
  const root = $('#modal-root');
  root.innerHTML = '<div class="ov" data-act="ovx"><div class="modal ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.label || 'Dialog') + '">' + html + '</div></div>';
  const f = $('input:not([type=hidden]):not([type=file]),select,textarea,button.btn', root.firstChild); if (f && !o.nofocus) setTimeout(function () { try { f.focus(); } catch (e) {} }, 60);
}
function closeModal(silent) { const root = $('#modal-root'); if (root.innerHTML) { root.innerHTML = ''; if (!silent && lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} } }
const mHead = function (t) { return '<div class="mh"><h2 class="h3">' + esc(t) + '</h2><button type="button" class="x" data-act="closeModal" aria-label="Tutup">' + ic('x') + '</button></div>'; };
function confirmBox(title, msg, ok, danger) {
  return new Promise(function (res) {
    openModal(mHead(title) + '<p style="margin-bottom:16px">' + esc(msg) + '</p><div class="row" style="justify-content:flex-end"><button class="btn o" data-act="cfNo">Batal</button><button class="btn ' + (danger ? 'd' : 'p') + '" data-act="cfYes">' + esc(ok || 'Ya') + '</button></div>', { label: title });
    S._cf = res;
  });
}

/* ------------------------------ router/layout ---------------------------- */
const V = {};
const NAV_B = [['beranda', 'home', 'Beranda'], ['tugas', 'tasks', 'Tugas'], ['pelanggan', 'users', 'Pelanggan'], ['tagihan', 'receipt', 'Tagihan'], ['talangan', 'wallet', 'Talangan'], ['riwayat', 'history', 'Riwayat']];
const NAV_A = [['dashboard', 'grid', 'Dashboard'], ['a-pelanggan', 'users', 'Data Pelanggan'], ['a-tugas', 'tasks', 'Pembagian Tugas'], ['talangan', 'wallet', 'Talangan'], ['laporan', 'bar', 'Laporan'], ['notifikasi', 'chat', 'Notifikasi WA'], ['crm', 'headset', 'CRM Kontak'], ['pengguna', 'user', 'Pengguna'], ['pengaturan', 'settings', 'Pengaturan']];
const TOP = { beranda: 'beranda', tugas: 'tugas', pelanggan: 'pelanggan', tagihan: 'tagihan', talangan: 'talangan', riwayat: 'riwayat', akun: 'akun', dashboard: 'dashboard', 'a-pelanggan': 'a-pelanggan', 'a-tugas': 'a-tugas', laporan: 'laporan', notifikasi: 'notifikasi', crm: 'crm', pengguna: 'pengguna', pengaturan: 'pengaturan', detail: 'tugas', bukti: 'riwayat' };
const homeView = function () { return isAdmin() ? 'dashboard' : 'beranda'; };
function nav(name, params) { S.stack = []; S.view = name; S.params = params || {}; S.ui.scrollKeep = 0; closeModal(true); render(); window.scrollTo(0, 0); }
function go(name, params) { S.stack.push({ view: S.view, params: S.params, y: window.scrollY }); S.view = name; S.params = params || {}; closeModal(true); render(); window.scrollTo(0, 0); }
function back() { const p = S.stack.pop(); if (!p) return nav(homeView()); S.view = p.view; S.params = p.params; render(); window.scrollTo(0, p.y || 0); }
function applyBrand() { const n = (S.cfg && S.cfg.APP_NAME) || 'BillmanTrack'; document.title = n; }
function brandHtml(dark) { const n = esc((S.cfg && S.cfg.APP_NAME) || 'BillmanTrack'); return '<span class="brand"><span class="logo">' + ic('plane', 'lg') + '</span><span>' + n + '<small>' + (isAdmin() ? 'Admin Penagihan' : 'Billman Tracker') + '</small></span></span>'; }
function layout() {
  const adm = isAdmin(), cur = TOP[S.view] || S.view, list = adm ? NAV_A : NAV_B;
  document.body.classList.toggle('admin', adm);
  const link = function (x, cls) { return '<button type="button" class="' + (cls || '') + '" data-act="nav" data-v="' + x[0] + '"' + (cur === x[0] ? ' aria-current="page"' : '') + '>' + (cls ? ic(x[1]) : '') + esc(x[2]) + '</button>'; };
  $('#topnav').innerHTML = adm ? '' : '<div class="in">' + brandHtml() + '<nav class="navlinks" aria-label="Menu">' + list.map(function (x) { return link(x); }).join('') + '</nav><span class="grow"></span><button type="button" class="pill" data-act="nav" data-v="akun">' + ic('user', 'sm') + esc((S.me.nama || '').split(' ')[0]) + '</button></div>';
  $('#sidebar').innerHTML = adm ? brandHtml() + list.map(function (x) { return link(x, 'nav'); }).join('') + '<div class="foot"><button type="button" class="nav" data-act="nav" data-v="akun" style="color:#D6E4FB;width:100%"' + (cur === 'akun' ? ' aria-current="page"' : '') + '>' + ic('user') + esc(S.me.nama) + '</button><button type="button" class="nav" style="color:#D6E4FB;width:100%" data-act="logout">' + ic('logout') + 'Keluar</button></div>' : '';
  $('#mtop').innerHTML = adm ? brandHtml() + '<button type="button" class="pill" style="color:#fff;border-color:rgba(255,255,255,.5)" data-act="nav" data-v="akun">' + ic('user', 'sm') + '</button>' : '';
  const bn = function (v, i, t) { return '<button type="button" data-act="nav" data-v="' + v + '"' + (cur === v ? ' aria-current="page"' : '') + '>' + ic(i) + '<span>' + t + '</span></button>'; };
  $('#bottomnav').innerHTML = '<div class="in">' + (adm ? bn('dashboard', 'grid', 'Dashboard') + bn('a-pelanggan', 'users', 'Pelanggan') + bn('a-tugas', 'tasks', 'Tugas') + bn('laporan', 'bar', 'Laporan') : bn('beranda', 'home', 'Beranda') + bn('tugas', 'tasks', 'Tugas') + '<button type="button" class="plus" data-act="quick" aria-label="Tambah catatan">' + ic('plus') + '</button>' + bn('riwayat', 'history', 'Riwayat')) + '<button type="button" data-act="menuMore" aria-label="Menu lainnya">' + ic('more') + '<span>Menu</span></button></div>';
}
function render(keep) {
  if (!S.me) return;
  const v = V[S.view] || V[homeView()], y = window.scrollY;
  layout();
  const m = $('#main');
  m.innerHTML = S.loaded || v.always ? v.render() : '<div class="wrap"><div class="sk" style="height:140px;margin-bottom:14px"></div><div class="grid g2"><div class="sk" style="height:90px"></div><div class="sk" style="height:90px"></div></div></div>';
  if (v.after && (S.loaded || v.always)) v.after();
  if (keep) window.scrollTo(0, y);
}

/* --------------------------------- login --------------------------------- */
const ORIGAMI = '<svg class="art" viewBox="0 0 1280 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-40 700 L260 430 L420 560 L640 380 L880 540 L1080 400 L1320 600 L1320 700Z" fill="#fff" opacity=".16"/><path d="M200 700 L520 470 L760 640 L1000 470 L1320 700Z" fill="#fff" opacity=".2"/><path d="M860 90 L1160 40 L1000 200 L960 150Z" fill="#fff" opacity=".95"/><path d="M860 90 L960 150 L930 215Z" fill="#fff" opacity=".7"/><path d="M1160 40 L1000 200 L1030 120Z" fill="#DCEBFF" opacity=".95"/><path d="M820 210 C760 250 700 190 640 230" stroke="#fff" stroke-width="3" stroke-dasharray="8 9" fill="none" opacity=".7" stroke-linecap="round"/><circle cx="170" cy="130" r="60" fill="#fff" opacity=".1"/><circle cx="420" cy="70" r="36" fill="#fff" opacity=".1"/></svg>';
function loginMode() {
  const hp = $('#lg-hp'), pin = $('#lg-pin'); if (!hp || !pin) return;
  const d = hp.value.trim().toLowerCase() === 'darurat';
  pin.maxLength = d ? 64 : 6; pin.placeholder = d ? 'Kata sandi darurat' : '••••••'; pin.inputMode = d ? 'text' : 'numeric'; pin.classList.toggle('pinbox', !d);
  const l = $('#lg-pin-l'); if (l) l.textContent = d ? 'Kata sandi darurat Admin' : 'PIN (6 digit)';
}
function showLogin(msg) {
  if (!msg && !Api.siap()) msg = 'Aplikasi belum dikonfigurasi: isi GAS_URL di js/config.js (lihat panduan).';
  closeModal(true); $('#toasts').innerHTML = ''; $('#shell').hidden = true; $('#login').hidden = false; document.body.classList.remove('admin');
  const n = esc((S.cfg && S.cfg.APP_NAME) || 'BillmanTrack');
  $('#login').innerHTML = '<div class="loginwrap">' + ORIGAMI + '<div class="card logincard"><div class="center" style="margin-bottom:18px"><span class="brand" style="justify-content:center"><span class="logo">' + ic('plane', 'lg') + '</span><span>' + n + '</span></span><p class="hand" style="color:var(--link);margin-top:6px">Catat dulu, tagih tenang.</p></div>' +
    '<h1 class="h2" style="margin-bottom:4px">Masuk</h1><p class="cap" style="margin-bottom:14px">Aplikasi operasional penagihan lapangan. Gunakan nomor HP dan PIN 6 digit dari Admin.</p>' +
    '<div id="lg-msg" role="alert" class="errtxt" style="margin-bottom:8px">' + esc(msg || '') + '</div>' +
    '<div class="field"><label for="lg-hp">Nomor HP</label><input id="lg-hp" class="input" type="text" inputmode="tel" autocomplete="username" data-in="lgHp" placeholder="08xxxxxxxxxx" value="' + esc(LS.g('lasthp') || '') + '"></div>' +
    '<div class="field" style="margin-top:12px"><label for="lg-pin" id="lg-pin-l">PIN (6 digit)</label><div style="position:relative"><input id="lg-pin" class="input pinbox" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" placeholder="••••••"><button type="button" data-act="togglePin" aria-label="Tampilkan PIN" style="position:absolute;right:4px;top:2px;width:44px;height:44px;color:var(--soft)">' + ic('eye') + '</button></div></div>' +
    '<button id="lg-go" class="btn p block" style="margin-top:18px" data-act="doLogin">' + ic('lock', 'sm') + 'Masuk</button><p class="cap center" style="margin-top:14px">Lupa PIN? Hubungi Admin untuk reset.</p></div></div>';
  setTimeout(function () { const e = $('#lg-hp'); if (e && !e.value) e.focus(); else if ($('#lg-pin')) $('#lg-pin').focus(); }, 50);
}
async function doLogin() {
  const hp = $('#lg-hp').value.trim(), pin = $('#lg-pin').value.trim(), msg = $('#lg-msg'), b = $('#lg-go');
  const dar = hp.toLowerCase() === 'darurat';
  if (!hp || (dar ? pin.length < 8 : !/^\d{6}$/.test(pin))) { msg.textContent = !hp ? 'Nomor HP wajib diisi.' : (dar ? 'Kata sandi darurat minimal 8 karakter.' : 'PIN harus 6 digit angka.'); return; }
  b.disabled = true; b.textContent = 'Memeriksa…'; msg.textContent = '';
  try {
    const r = await call('login', { hp: hp, pin: pin });
    const prev = LS.g('me');
    if (prev && prev.user_id !== r.user.user_id) { LS.d('data'); LS.d('outbox'); LS.d('failed'); S.outbox = []; S.failed = []; S.loaded = false; S.revs = {}; TBL.forEach(function (n) { S.t[n] = []; }); }
    S.tok = r.token; S.me = r.user; S.pinBawaan = !!r.pinLemah; LS.s('tok', S.tok); LS.s('me', S.me); if (!dar) LS.s('lasthp', hp); LS.s('pinb', S.pinBawaan);
    if (S.loaded === false) { const d = LS.g('data'); if (d && d.u === S.me.user_id) hydrate(d); }
    enterApp();
  } catch (e) { b.disabled = false; b.innerHTML = ic('lock', 'sm') + 'Masuk'; msg.textContent = e.message; }
}
function hydrate(d) { S.t = d.t; TBL.forEach(function (n) { if (!S.t[n]) S.t[n] = []; }); S.revs = d.revs || {}; S.cfg = d.cfg || S.cfg; S.stats = d.stats || {}; S.off = d.off || 0; S.loaded = true; reindex(); }
function enterApp() {
  $('#login').hidden = true; $('#login').innerHTML = ''; $('#shell').hidden = false; applyBrand();
  S.stack = []; S.view = homeView(); S.params = {}; render(); window.scrollTo(0, 0);
  doSync(!S.loaded); flush(); startPoll();
}
function onAuthLost(msg) { S.tok = null; LS.d('tok'); stopPoll(); closeModal(true); showLogin(msg || 'Sesi berakhir. Silakan masuk kembali.'); }
async function logout(force) {
  if (!force && S.outbox.length) { const ok = await confirmBox('Masih ada transaksi belum terkirim', S.outbox.length + ' transaksi masih menunggu sinyal. Jika keluar sekarang, transaksi ini TIDAK akan terkirim. Tetap keluar?', 'Tetap keluar', true); if (!ok) return; }
  S.tok = null; LS.d('tok'); LS.d('me'); LS.d('data'); LS.d('outbox'); S.outbox = []; S.loaded = false; S.revs = {}; TBL.forEach(function (n) { S.t[n] = []; }); S.me = null; stopPoll(); updateNet(); showLogin();
}
let pollT = null;
/** Polling adaptif (gas-scale-turbo): 20 dtk saat aktif, 60 dtk saat diam, jarang saat tab tersembunyi. */
function startPoll() {
  stopPoll();
  const tick = function () {
    if (!S.tok) return;
    if (!document.hidden) doSync(false);
    const idle = Date.now() - S.lastActive > 90000;
    pollT = setTimeout(tick, document.hidden ? 120000 : (idle ? 60000 : 20000));
  };
  pollT = setTimeout(tick, 20000);
}
function stopPoll() { clearTimeout(pollT); pollT = null; }
['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { S.lastActive = Date.now(); }, { passive: true }); });
