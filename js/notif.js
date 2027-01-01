'use strict';
/* ============================================================================
   notif.js — modul Notifikasi WhatsApp/Email, Blast, dan CRM Kontak (khusus Admin)
   Data modul ini TIDAK ikut sinkron utama: diambil per tab (paginasi) lalu disimpan di memori (S.nx).
   Rahasia: token Fonnte hanya DIKIRIM ke server; yang kembali hanya versi tersamar.
   ========================================================================== */
Object.assign(BD, { 'Antri': ['belum', 'clock'], 'Proses': ['janji', 'clock'], 'Terkirim': ['lunas', 'check-circle'], 'Gagal': ['menunggak', 'alert'], 'Terdaftar': ['lunas', 'check-circle'], 'Tidak Terdaftar': ['menunggak', 'alert'], 'Belum dicek': ['belum', 'circle'], 'Berjalan': ['janji', 'clock'], 'Selesai': ['lunas', 'check-circle'], 'Dihentikan': ['kosong', 'x'] });
S.nx = { bf: { j: '', p: 'Halo {nama}, mengingatkan tagihan listrik Anda sebesar {sisa} ({periode}). Mohon segera diselesaikan. Terima kasih.\n— {institusi}', st: 'Menunggak', rbm: '', bm: '' }, tab: 'status', status: null, list: null, listF: { status: '' }, blast: null, prev: null, crm: null, crmF: { q: '', segmen: '', statusWA: '', optout: false, offset: 0 }, sel: {} };
const NX_VARS = ['nama', 'periode', 'jumlah', 'metode', 'sisa', 'noInvoice', 'link', 'tanggal', 'pelanggan', 'petugas', 'referensi', 'alasan', 'institusi'];
const nxEditing = function () { const a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#main').contains(a); };
function nxRefresh() { if ((S.view === 'notifikasi' || S.view === 'crm') && !$('.ov') && !nxEditing()) render(true); }
async function nxMuat(kind, force) {
  const nx = S.nx;
  let baru = false;                                   // render ulang HANYA bila ada data yang benar-benar dimuat (mencegah loop render)
  try {
    if (kind === 'status' && (force || !nx.status)) { nx.status = await call('notifStatus'); baru = true; }
    else if (kind === 'list' && (force || !nx.list)) { nx.list = await call('notifList', { status: nx.listF.status, limit: 100 }); baru = true; }
    else if (kind === 'blast' && (force || !nx.blast)) { nx.blast = (await call('blastList')).rows; baru = true; }
    else if (kind === 'crm' && (force || !nx.crm)) { nx.crm = await call('crmList', Object.assign({ limit: 50 }, nx.crmF)); baru = true; }
  } catch (e) { toast(e.message, 'err'); }
  if (baru) nxRefresh();
}
const sw = function (id, label, on, k, hint) { return '<label class="li" style="min-height:60px;cursor:pointer"><span class="grow"><span class="t" style="display:block">' + label + '</span>' + (hint ? '<span class="d" style="display:block">' + hint + '</span>' : '') + '</span><input type="checkbox" role="switch" id="' + id + '" data-in="nxSw" data-k="' + k + '"' + (on ? ' checked' : '') + ' style="width:26px;height:26px"></label>'; };

/* ================================ NOTIFIKASI =============================== */
V.notifikasi = {
  live: false, always: true,
  render: function () {
    const nx = S.nx, st = nx.status, tabs = [['status', 'Pengaturan'], ['antrian', 'Antrean &amp; Riwayat'], ['blast', 'Blast WhatsApp']];
    let body = '<div class="sk" style="height:160px"></div>';
    if (nx.tab === 'status' && st) body = nxStatusHtml(st);
    else if (nx.tab === 'antrian') body = nx.list ? nxListHtml(nx.list) : body;
    else if (nx.tab === 'blast') body = nxBlastHtml(nx.blast);
    return '<div class="wrap">' + pageHead('Notifikasi WhatsApp', 'Kirim otomatis tanpa memperlambat transaksi — diproses antrean tiap menit', '<button class="btn o sm" data-act="nxRefresh">' + ic('refresh', 'sm') + 'Segarkan</button>') +
      '<div class="tabs" role="tablist" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (nx.tab === t[0]) + '" data-act="nxTab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + body + '</div>';
  },
  after: function () { nxMuat('status'); if (S.nx.tab === 'antrian') nxMuat('list'); if (S.nx.tab === 'blast') nxMuat('blast'); }
};
function nxStatusHtml(st) {
  const mx = st.matriks, a = st.antrian;
  return '<div class="grid g2" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start">' +
    '<div class="card pad stack"><h2 class="h3">Saklar &amp; koneksi</h2>' + sw('sw-wa', 'WhatsApp otomatis', st.waSwitch, 'waSwitch', st.waSiap ? 'Siap mengirim' : 'Belum siap — isi token Fonnte') + sw('sw-em', 'Email', st.emailSwitch, 'emailSwitch', 'Untuk pengajuan pembatalan ke email Admin') + sw('sw-lk', 'Sertakan tautan PDF bukti', st.linkBukti, 'linkBukti', 'PDF dibuat saat pengiriman, bukan saat transaksi') +
    '<div class="divider"></div><h3 class="h4">Token Fonnte</h3><p class="cap">Disimpan di server (Script Properties). Browser hanya melihat versi tersamar.</p><div class="row wrapx"><span class="badge s-' + (st.token.ada ? 'lunas' : 'menunggak') + '">' + (st.token.ada ? 'Tersimpan: ' + esc(st.token.masked) : 'Belum diisi') + '</span></div>' +
    '<div class="field"><label for="nx-token">Tempel token baru</label><input id="nx-token" class="input" type="password" autocomplete="off" placeholder="Token dari dashboard Fonnte"></div><div class="row wrapx"><button class="btn p sm" data-act="nxToken">Simpan token</button>' + (st.token.ada ? '<button class="btn g sm" data-act="nxTokenDel">Hapus token</button>' : '') + '</div>' +
    '<div class="divider"></div><h3 class="h4">Uji kirim</h3><div class="row wrapx"><input id="nx-tes" class="input grow" inputmode="tel" placeholder="Nomor tujuan uji, mis. 0812…"><button class="btn o sm" data-act="nxTes"' + (st.token.ada ? '' : ' disabled') + '>Kirim uji</button></div><div class="errtxt" id="e-m"></div></div>' +
    '<div class="card pad stack"><h2 class="h3">Batch &amp; jeda (anti-banned)</h2><div class="grid g3 keep"><div class="field"><label for="nx-b">Ukuran batch</label><select id="nx-b" class="select">' + [10, 20, 50].map(function (n) { return '<option' + (st.batch === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div><div class="field"><label for="nx-j1">Jeda min (dtk)</label><input id="nx-j1" class="input" type="number" min="1" max="30" value="' + st.jedaMin + '"></div><div class="field"><label for="nx-j2">Jeda maks (dtk)</label><input id="nx-j2" class="input" type="number" min="1" max="30" value="' + st.jedaMax + '"></div></div><button class="btn p sm" data-act="nxBatchSave" style="align-self:flex-start">Simpan</button>' +
    '<div class="divider"></div><h3 class="h4">Antrean saat ini</h3><div class="row wrapx">' + ['Antri', 'Proses', 'Terkirim', 'Gagal'].map(function (k) { return badge(k).replace('</svg>' + k, '</svg>' + k + ': ' + a[k]); }).join('') + '</div>' +
    (st.trigger.prosesAntrianNotif ? '<p class="cap">' + ic('check-circle', 'sm') + ' Trigger antrean aktif.</p>' : '<div class="card pad-sm" style="border-left:5px solid var(--warn)"><b>Trigger belum terpasang.</b><div class="cap">Jalankan <code>pasangPemicu()</code> sekali dari editor Apps Script agar pesan terkirim otomatis.</div></div>') + '</div></div>' +
    '<div class="card pad" style="margin-top:14px"><h2 class="h3" style="margin-bottom:6px">Matriks kejadian</h2><p class="cap" style="margin-bottom:8px">Saklar utama harus aktif agar matriks berlaku. Pelanggan yang menolak (opt-out) tidak pernah dikirimi.</p><div class="tblw"><table class="tbl"><thead><tr><th>Kejadian</th><th>WA</th><th>Email</th><th></th></tr></thead><tbody>' + Object.keys(mx).map(function (k) { return '<tr><td><b>' + esc(mx[k].label) + '</b><br><span class="cap">' + esc(mx[k].pesan.slice(0, 70)) + '…</span></td><td><input type="checkbox" data-in="nxMx" data-ev="' + k + '" data-ch="wa"' + (mx[k].wa ? ' checked' : '') + ' aria-label="WA ' + esc(mx[k].label) + '" style="width:24px;height:24px"></td><td><input type="checkbox" data-in="nxMx" data-ev="' + k + '" data-ch="email"' + (mx[k].email ? ' checked' : '') + ' aria-label="Email ' + esc(mx[k].label) + '" style="width:24px;height:24px"></td><td><button class="btn g sm" data-act="nxMsg" data-ev="' + k + '">' + ic('edit', 'sm') + 'Ubah pesan</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function nxListHtml(l) {
  const f = S.nx.listF, a = l.antrian, sel = S.nx.sel;
  return '<div class="chips">' + ['', 'Antri', 'Proses', 'Terkirim', 'Gagal', 'Batal'].map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (f.status === k) + '" data-act="nxFilter" data-v="' + k + '">' + (k || 'Semua') + (k ? ' <span class="n">' + (a[k] || 0) + '</span>' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="row wrapx" style="margin-bottom:8px"><button class="btn o sm" data-act="nxAksi" data-a="ulang">Kirim ulang terpilih</button><button class="btn g sm" data-act="nxAksi" data-a="batal">Batalkan terpilih</button><span class="cap">' + l.total + ' pesan' + '</span></div>' +
    (l.rows.length ? '<div class="card tblw"><table class="tbl"><thead><tr><th></th><th>Dibuat</th><th>Kanal</th><th>Tujuan</th><th>Kejadian</th><th>Status</th><th>Coba</th><th>Respon</th></tr></thead><tbody>' + l.rows.map(function (r) { return '<tr><td><input type="checkbox" data-in="nxSel" data-id="' + esc(r.AntrianID) + '"' + (sel[r.AntrianID] ? ' checked' : '') + ' aria-label="Pilih pesan ' + esc(r.NamaPenerima) + '"></td><td>' + tglJam(r.DibuatPada).replace(' WIB', '') + '</td><td>' + esc(r.Kanal) + '</td><td><b>' + esc(r.NamaPenerima) + '</b><br><span class="cap num">' + esc(r.Tujuan) + '</span></td><td>' + esc(r.Event) + '</td><td>' + badge(r.Status) + '</td><td class="r">' + r.Percobaan + '</td><td class="cap">' + esc(r.Respon) + '</td></tr>'; }).join('') + '</tbody></table></div>' : emptyBox('chat', 'Belum ada pesan', 'Pesan muncul di sini setelah transaksi atau blast.'));
}
function nxBlastHtml(rows) {
  const rbms = Array.from(new Set(S.t.Pelanggan.map(function (p) { return p.rbm; }).filter(Boolean))).sort(), pv = S.nx.prev, f = S.nx.bf;
  const opts = function (list, cur, semua) { return (semua ? '<option value="">' + semua + '</option>' : '') + list.map(function (x) { return '<option' + (cur === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); };
  return '<div class="card pad stack"><h2 class="h3">Buat blast</h2><div class="field"><label for="bl-j">Judul (internal)</label><input id="bl-j" class="input" maxlength="80" data-in="blF" data-k="j" value="' + esc(f.j) + '" placeholder="Mis. Pengingat tunggakan Desember"></div>' +
    '<div class="grid g3 keep"><div class="field"><label for="bl-st">Status pelanggan</label><select id="bl-st" class="select" data-in="blF" data-k="st">' + opts(['Menunggak', 'Belum Dibayar', 'Ditalangi', 'Lunas', 'Semua'], f.st) + '</select></div><div class="field"><label for="bl-rbm">RBM</label><select id="bl-rbm" class="select" data-in="blF" data-k="rbm">' + opts(rbms, f.rbm, 'Semua') + '</select></div><div class="field"><label for="bl-bm">Billman</label><select id="bl-bm" class="select" data-in="blF" data-k="bm">' + bmOpts(f.bm, 'Semua') + '</select></div></div>' +
    '<div class="field"><label for="bl-p">Isi pesan</label><textarea id="bl-p" class="textarea" maxlength="1000" data-in="blF" data-k="p">' + esc(f.p) + '</textarea><div class="hint">Variabel: {nama} {sisa} {periode} {institusi}</div></div>' +
    (pv ? '<div class="card pad-sm" style="border-left:5px solid var(--primary)"><b>' + pv.total + ' penerima</b> <span class="cap">• tanpa nomor valid: ' + pv.tanpaHp + ' • opt-out: ' + pv.dioptout + '</span><div class="cap" style="margin-top:4px;white-space:pre-wrap">Contoh: ' + esc(pv.contoh) + '</div></div>' : '') +
    '<div class="errtxt" id="e-m"></div><div class="row wrapx"><button class="btn o" data-act="blastPreview">Pratinjau penerima</button><button class="btn p" data-act="blastStart"' + (S.cfg.WA_SIAP === '1' ? '' : ' disabled') + '>' + ic('chat', 'sm') + 'Mulai blast</button></div>' + (S.cfg.WA_SIAP === '1' ? '' : '<p class="cap">Aktifkan saklar WhatsApp dan isi token pada tab Pengaturan.</p>') + '</div>' +
    '<div class="card pad" style="margin-top:14px"><h2 class="h3" style="margin-bottom:8px">Riwayat blast</h2>' + (rows && rows.length ? rows.map(function (b) { const done = b.Terkirim + b.Gagal, pc = b.Total ? Math.round(done / b.Total * 100) : 0; return '<div class="stack" style="gap:5px;padding:10px 0;border-top:1px solid var(--line)"><div class="row sp wrapx"><b>' + esc(b.Judul) + '</b>' + badge(b.Status) + '</div><div class="bar"><i style="width:' + pc + '%"></i></div><div class="row sp wrapx"><span class="cap">' + b.Terkirim + ' terkirim • ' + b.Gagal + ' gagal • total ' + b.Total + ' • batch ' + b.UkuranBatch + '</span>' + (b.Status === 'Berjalan' ? '<button class="btn g sm" data-act="blastStop" data-id="' + esc(b.BlastID) + '">Hentikan</button>' : '<span class="cap">' + tglJam(b.Tanggal).replace(' WIB', '') + '</span>') + '</div></div>'; }).join('') : '<p class="cap">' + (rows ? 'Belum ada blast.' : 'Memuat…') + '</p>') + '</div>';
}

/* ================================== CRM ==================================== */
V.crm = {
  live: false, always: true,
  render: function () {
    const nx = S.nx, c = nx.crm, f = nx.crmF;
    const hit = c ? c.hitung : { Terdaftar: 0, 'Tidak Terdaftar': 0, Belum: 0, OptOut: 0 };
    const kpi = function (l, v) { return '<div class="card kpi"><span class="l">' + l + '</span><span class="v num">' + v + '</span></div>'; };
    return '<div class="wrap">' + pageHead('CRM Kontak', 'Pelanggan, Billman, dan Admin dalam satu daftar — dengan opt-out dan status WhatsApp', '<button class="btn p sm" data-act="crmSync">' + ic('refresh', 'sm') + 'Sinkron dari Pelanggan</button><button class="btn o sm" data-act="crmCek"' + (S.cfg.WA_SIAP === '1' || (nx.status && nx.status.token.ada) ? '' : ' disabled') + '>Cek nomor WA</button><button class="btn g sm" data-act="crmDup">Duplikat</button>') +
      '<div class="grid g4 keep" style="margin-bottom:12px">' + kpi('Terdaftar WA', c ? hit.Terdaftar : '…') + kpi('Tidak terdaftar', c ? hit['Tidak Terdaftar'] : '…') + kpi('Belum dicek', c ? hit.Belum : '…') + kpi('Opt-out', c ? hit.OptOut : '…') + '</div>' +
      '<div class="row wrapx" style="margin-bottom:10px"><div class="field grow" style="min-width:200px"><label class="sr" for="crm-q">Cari</label><input id="crm-q" class="input" type="search" data-in="crmQ" placeholder="Cari nama, nomor, tag…" value="' + esc(f.q) + '"></div><select class="select" style="width:auto" data-in="crmF" data-k="segmen" aria-label="Segmen"><option value="">Semua segmen</option>' + ['Pelanggan', 'Billman', 'Admin'].map(function (s) { return '<option' + (f.segmen === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><select class="select" style="width:auto" data-in="crmF" data-k="statusWA" aria-label="Status WA"><option value="">Semua status WA</option>' + ['Terdaftar', 'Tidak Terdaftar', 'Belum'].map(function (s) { return '<option' + (f.statusWA === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><label class="chip"><input type="checkbox" data-in="crmF" data-k="optout"' + (f.optout ? ' checked' : '') + '> Hanya opt-out</label></div>' +
      '<div id="crm-lst">' + crmTable(c) + '</div></div>';
  },
  after: function () { nxMuat('crm'); nxMuat('status'); }
};
function crmTable(c) {
  if (!c) return '<div class="sk" style="height:200px"></div>';
  if (!c.rows.length) return emptyBox('headset', S.nx.crmF.q || S.nx.crmF.segmen || S.nx.crmF.statusWA ? 'Tidak ada kontak yang cocok' : 'Belum ada kontak', 'Tekan "Sinkron dari Pelanggan" untuk mengisi CRM dari data pelanggan dan pengguna.');
  const f = S.nx.crmF, awal = f.offset + 1, akhir = f.offset + c.rows.length;
  return '<div class="card tblw"><table class="tbl"><thead><tr><th>Nama</th><th>No. WA</th><th>Segmen</th><th>Status WA</th><th>Tag</th><th class="r">Pesan</th><th>Opt-out</th></tr></thead><tbody>' + c.rows.map(function (k) { return '<tr class="clk" tabindex="0" data-act="crmOpen" data-id="' + esc(k.KontakID) + '"><td><b>' + esc(k.Nama) + '</b><br><span class="cap">' + esc(k.Info) + '</span></td><td class="num">' + esc(k.NoWA || '—') + '</td><td>' + esc(k.Segmen) + '</td><td>' + (k.NoWA ? badge(k.StatusWA || 'Belum dicek') : '<span class="cap">tanpa nomor</span>') + '</td><td>' + esc(k.Tag) + '</td><td class="r">' + k.JumlahPesan + '</td><td>' + (k.OptOut === 'YA' ? badge('Batal').replace('Batal', 'Opt-out') : '') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="row sp wrapx" style="margin-top:10px"><span class="cap">' + awal + '–' + akhir + ' dari ' + c.total + '</span><div class="row"><button class="btn o sm" data-act="crmPage" data-d="-1"' + (f.offset ? '' : ' disabled') + '>' + ic('arrow-left', 'sm') + 'Sebelumnya</button><button class="btn o sm" data-act="crmPage" data-d="1"' + (akhir < c.total ? '' : ' disabled') + '>Berikutnya' + ic('arrow-right', 'sm') + '</button></div></div>';
}
async function crmDetail(id) {
  const k = S.nx.crm.rows.find(function (x) { return x.KontakID === id; }); if (!k) return;
  openModal(mHead(k.Nama) + '<div class="sk" style="height:120px"></div>', { label: 'Detail kontak', wide: true });
  let inter = []; try { inter = (await call('crmInteraksi', { id: id })).rows; } catch (e) {}
  openModal(mHead(k.Nama) + '<p class="cap">' + esc(k.Segmen) + ' • ' + esc(k.Info) + ' • WA: ' + esc(k.NoWA || '—') + '</p><div class="stack"><div class="grid g2 keep"><div class="field"><label for="k-tag">Tag (pisahkan koma)</label><input id="k-tag" class="input" value="' + esc(k.Tag) + '" maxlength="120"></div><div class="field"><label for="k-em">Email</label><input id="k-em" class="input" type="email" value="' + esc(k.Email) + '"></div></div><div class="field"><label for="k-cat">Catatan</label><textarea id="k-cat" class="textarea" maxlength="400">' + esc(k.Catatan) + '</textarea></div><label class="row" style="min-height:44px"><input type="checkbox" id="k-opt"' + (k.OptOut === 'YA' ? ' checked' : '') + ' style="width:22px;height:22px"> Tolak pesan (opt-out) — tidak dikirimi notifikasi maupun blast</label><div class="errtxt" id="e-m"></div><div class="row wrapx"><button class="btn p grow" data-act="crmSave" data-id="' + esc(id) + '">Simpan</button>' + (k.NoWA ? '<a class="btn o" target="_blank" rel="noopener" href="' + waLink(k.NoWA, 'Halo ' + k.Nama + ',') + '">' + ic('chat', 'sm') + 'Chat manual</a>' : '') + '</div>' +
    '<div class="divider"></div><h3 class="h4">Catat interaksi</h3><div class="row wrapx"><select id="k-kn" class="select" style="width:auto">' + ['Telepon', 'Kunjungan', 'WA', 'Email', 'Lainnya'].map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select><input id="k-rg" class="input grow" maxlength="300" placeholder="Ringkasan, mis. janji bayar Jumat"><button class="btn o sm" data-act="crmCatat" data-id="' + esc(id) + '">Catat</button></div>' +
    '<h3 class="h4">Riwayat</h3>' + (inter.length ? inter.slice(0, 8).map(function (i) { return '<div class="row sp wrapx" style="padding:6px 0;border-top:1px solid var(--line)"><span>' + esc(i.Ringkasan) + '</span><span class="cap">' + esc(i.Kanal) + ' • ' + tglJam(i.Tanggal).replace(' WIB', '') + '</span></div>'; }).join('') : '<p class="cap">Belum ada interaksi.</p>') + '</div>', { label: 'Detail kontak', wide: true, nofocus: true });
}
const nxSimpan = async function (payload, okMsg) { try { S.nx.status = await call('notifSimpan', payload); if (okMsg) toast(okMsg, 'ok'); await doSync(true); } catch (e) { setErr(e.message); toast(e.message, 'err'); } if (S.view === 'notifikasi' && !$('.ov')) render(true); };
const blastFilter = function () { const f = S.nx.bf; return { status: f.st, rbm: f.rbm, billman_id: f.bm }; };

window.NOTIF_ACT = {
  nxTab: function (el) { S.nx.tab = el.dataset.v; render(true); },
  nxRefresh: function () { const k = S.view === 'crm' ? 'crm' : S.nx.tab === 'antrian' ? 'list' : S.nx.tab === 'blast' ? 'blast' : 'status'; S.nx.status = null; nxMuat('status', true); if (k !== 'status') nxMuat(k, true); },
  nxToken: async function (el) { const v = ($('#nx-token').value || '').trim(); if (v.length < 10) return setErr('Token terlalu pendek.'); el.disabled = true; try { await call('simpanRahasia', { FONNTE_TOKEN: v }); toast('Token tersimpan di server', 'ok'); S.nx.status = null; await doSync(true); nxMuat('status', true); } catch (e) { setErr(e.message); el.disabled = false; } },
  nxTokenDel: async function () { if (!await confirmBox('Hapus token Fonnte?', 'Pengiriman WhatsApp otomatis akan berhenti sampai token baru diisi.', 'Hapus token', true)) return; try { await call('simpanRahasia', { FONNTE_TOKEN: '__HAPUS__' }); toast('Token dihapus', 'ok'); await doSync(true); nxMuat('status', true); } catch (e) { toast(e.message, 'err'); } },
  nxTes: async function (el) { el.disabled = true; try { const r = await call('notifTes', { hp: $('#nx-tes').value }); toast(r.ok ? 'Uji kirim berhasil diteruskan ke Fonnte' : 'Gagal: ' + r.pesan, r.ok ? 'ok' : 'err'); } catch (e) { setErr(e.message); } el.disabled = false; },
  nxBatchSave: function () { nxSimpan({ batch: +$('#nx-b').value, jedaMin: +$('#nx-j1').value, jedaMax: +$('#nx-j2').value }, 'Batch dan jeda disimpan'); },
  nxMsg: function (el) { const k = el.dataset.ev, m = S.nx.status.matriks[k]; openModal(mHead('Ubah pesan') + '<p class="cap" style="margin-bottom:8px">' + esc(m.label) + '</p><div class="stack"><div class="field"><label for="nm-p">Isi pesan</label><textarea id="nm-p" class="textarea" style="min-height:150px" maxlength="600">' + esc(m.pesan) + '</textarea><div class="hint">Variabel: ' + NX_VARS.map(function (v) { return '{' + v + '}'; }).join(' ') + '</div></div><div class="errtxt" id="e-m"></div><button class="btn p" data-act="nxMsgSave" data-ev="' + k + '">Simpan pesan</button></div>', { label: 'Ubah pesan' }); },
  nxMsgSave: async function (el) { try { S.nx.status = await call('notifSimpan', { matriks: { [el.dataset.ev]: { pesan: $('#nm-p').value } } }); closeModal(); toast('Pesan disimpan', 'ok'); nxRefresh(); } catch (e) { setErr(e.message); } },
  nxFilter: function (el) { S.nx.listF.status = el.dataset.v; S.nx.list = null; S.nx.sel = {}; render(true); },
  nxAksi: async function (el) { const ids = Object.keys(S.nx.sel); if (!ids.length) return toast('Pilih pesan terlebih dahulu.', 'err'); try { const r = await call('notifAksi', { aksi: el.dataset.a, ids: ids }); toast(r.diubah + ' pesan diproses', 'ok'); S.nx.sel = {}; S.nx.list = null; nxMuat('list', true); } catch (e) { toast(e.message, 'err'); } },
  blastPreview: async function (el) { const p = S.nx.bf.p; el.disabled = true; try { S.nx.prev = await call('blastPratinjau', { filter: blastFilter(), pesan: p }); nxRefresh(); } catch (e) { setErr(e.message); } el.disabled = false; },
  blastStart: async function (el) {
    const j = S.nx.bf.j.trim(), p = S.nx.bf.p; if (j.length < 3) return setErr('Judul wajib diisi.');
    let pv; try { pv = await call('blastPratinjau', { filter: blastFilter(), pesan: p }); } catch (e) { return setErr(e.message); }
    if (!await confirmBox('Mulai blast ke ' + pv.total + ' penerima?', 'Pesan dikirim bertahap dalam batch dengan jeda acak. Anda dapat menghentikannya kapan saja.', 'Mulai blast')) return;
    el.disabled = true; try { const r = await call('blastBuat', { judul: j, pesan: p, filter: blastFilter() }); toast('Blast dimulai: ' + r.total + ' pesan diantre', 'ok'); S.nx.prev = null; S.nx.bf.j = ''; S.nx.blast = null; nxMuat('blast', true); } catch (e) { setErr(e.message); el.disabled = false; }
  },
  blastStop: async function (el) { if (!await confirmBox('Hentikan blast ini?', 'Pesan yang belum terkirim akan dibatalkan.', 'Hentikan', true)) return; try { const r = await call('blastStop', { blastId: el.dataset.id }); toast(r.dibatalkan + ' pesan dibatalkan', 'ok'); nxMuat('blast', true); } catch (e) { toast(e.message, 'err'); } },
  crmSync: async function (el) { el.disabled = true; try { const r = await call('crmSync', {}); toast('CRM: ' + r.baru + ' baru, ' + r.diperbarui + ' diperbarui, total ' + r.total, 'ok'); S.nx.crm = null; nxMuat('crm', true); } catch (e) { toast(e.message, 'err'); el.disabled = false; } },
  crmCek: async function (el) { el.disabled = true; el.textContent = 'Memeriksa…'; try { const r = await call('crmCekWA', {}, { timeout: 60000 }); toast(r.diperiksa + ' nomor diperiksa' + (r.sisa ? ' — sisa ' + r.sisa + ' (tekan lagi)' : ''), 'ok'); S.nx.crm = null; nxMuat('crm', true); } catch (e) { toast(e.message, 'err'); render(true); } },
  crmDup: async function () { try { const r = await call('crmDuplikat'); openModal(mHead('Nomor WA ganda') + (r.grup.length ? r.grup.map(function (g) { return '<div style="padding:8px 0;border-top:1px solid var(--line)"><b class="num">' + esc(g.NoWA) + '</b><div class="cap">' + g.kontak.map(function (k) { return esc(k.Nama) + ' (' + esc(k.Segmen) + ')'; }).join(' • ') + '</div></div>'; }).join('') : '<p>Tidak ada nomor ganda.</p>'), { label: 'Duplikat' }); } catch (e) { toast(e.message, 'err'); } },
  crmOpen: function (el) { crmDetail(el.dataset.id); },
  crmPage: function (el) { const f = S.nx.crmF; f.offset = Math.max(0, f.offset + 50 * (+el.dataset.d)); S.nx.crm = null; nxMuat('crm', true); },
  crmSave: async function (el) { try { await call('crmUbah', { id: el.dataset.id, Tag: $('#k-tag').value, Catatan: $('#k-cat').value, Email: $('#k-em').value, OptOut: $('#k-opt').checked }); closeModal(); toast('Kontak disimpan', 'ok'); nxMuat('crm', true); } catch (e) { setErr(e.message); } },
  crmCatat: async function (el) { try { await call('crmCatat', { id: el.dataset.id, kanal: $('#k-kn').value, ringkasan: $('#k-rg').value }); toast('Interaksi dicatat', 'ok'); crmDetail(el.dataset.id); } catch (e) { setErr(e.message); } }
};
window.NOTIF_INP = {
  blF: function (el) { S.nx.bf[el.dataset.k] = el.value; if (el.dataset.k !== 'j' && el.dataset.k !== 'p') S.nx.prev = null; },
  nxSw: function (el) { nxSimpan({ [el.dataset.k]: el.checked }, 'Pengaturan disimpan'); },
  nxMx: function (el) { nxSimpan({ matriks: { [el.dataset.ev]: { [el.dataset.ch]: el.checked } } }, 'Matriks disimpan'); },
  nxSel: function (el) { if (el.checked) S.nx.sel[el.dataset.id] = 1; else delete S.nx.sel[el.dataset.id]; },
  crmQ: debounce(function (el) { S.nx.crmF.q = el.value; S.nx.crmF.offset = 0; S.nx.crm = null; call('crmList', Object.assign({ limit: 50 }, S.nx.crmF)).then(function (c) { S.nx.crm = c; const l = $('#crm-lst'); if (l && S.view === 'crm') l.innerHTML = crmTable(c); }).catch(function (e) { toast(e.message, 'err'); }); }, 350),
  crmF: function (el) { const f = S.nx.crmF; f[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; f.offset = 0; S.nx.crm = null; nxMuat('crm', true); }
};
/* auto-segar antrean tiap 15 dtk saat tab Antrean terbuka dan layar aktif */
setInterval(function () { if (S.view === 'notifikasi' && S.nx.tab === 'antrian' && !document.hidden && S.tok && !$('.ov') && !nxEditing()) { S.nx.list = null; nxMuat('list', true); } }, 15000);
