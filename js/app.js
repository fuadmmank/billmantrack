/* ====== app.js — aksi, input, event global, boot ====== */
/* ============================== EVENT & AKSI ============================== */
const CH = {
  tugasStatus: function (v) { const f = uiF('tugas'); f.status = v; f.limit = 50; }, pelStatus: function (v) { const f = uiF('pelanggan'); f.status = v; f.limit = 50; }, tagStatus: function (v) { const f = uiF('tagihan'); f.status = v; f.limit = 50; },
  talTab: function (v) { uiF('talangan').tab = v; }, talSumber: function (v) { uiF('talangan').sumber = v; }, rwPre: function (v) { const f = uiF('riwayat'); f.pre = v; f.limit = 50; }
};
const QL = { tugas: function () { const f = uiF('tugas'); return tugasItems(tugasList(), f); }, pelanggan: function () { return pelItems(uiF('pelanggan')); }, tagihan: function () { return tagItems(uiF('tagihan')); }, riwayat: function () { return riwayatTable(riwayatData()); }, apel: aPelTable };
const refreshList = function (k) { const e = $('#lst'); if (e && QL[k]) e.innerHTML = QL[k](); };
const ACT = {
  nav: function (el) { nav(el.dataset.v); }, back: back, closeModal: function () { closeModal(); }, toastx: function (el) { el.closest('.toast').remove(); },
  ovx: function (el, ev) { if (ev.target === el) closeModal(); }, cfYes: function () { closeModal(true); if (S._cf) S._cf(true); }, cfNo: function () { closeModal(); if (S._cf) S._cf(false); },
  logout: function () { logout(); }, togglePin: function () { const i = $('#lg-pin'); i.type = i.type === 'password' ? 'text' : 'password'; }, doLogin: doLogin,
  theme: function () { const d = document.documentElement.dataset.theme === 'dark'; document.documentElement.dataset.theme = d ? 'light' : 'dark'; LS.s('theme', d ? 'light' : 'dark'); render(true); },
  syncNow: async function () { await doSync(false); toast(S.online ? 'Data sudah terbaru' : 'Tidak ada sinyal', S.online ? 'ok' : 'err'); render(true); }, clearFailed: function () { S.failed = []; LS.d('failed'); render(true); },
  chip: function (el) { const k = el.dataset.k; if (CH[k]) { CH[k](el.dataset.v); render(true); } },
  more: function (el) { const k = el.dataset.k, f = uiF(k); f.limit = (f.limit || 50) + 50; refreshList(k); },
  open: function (el) { S.form = null; go('detail', { id: el.dataset.id, tg: el.dataset.tg || '' }); },
  openBukti: function (el) { go('bukti', { no: el.dataset.no }); },
  ctab: function (el) { S.ui.cari.tab = el.dataset.v; S.ui.cari.status = ''; render(true); },
  cari: function () {
    const q = S.ui.cari, t = q.tab;
    if (t === 'tugas') { const f = uiF('tugas', { status: 'Semua', tanggal: todayS() }); f.q = q.q; f.rbm = q.rbm; f.status = q.status || 'Semua'; f.tanggal = q.tanggal || todayS(); f.limit = 50; nav('tugas'); }
    else if (t === 'pelanggan') { const f = uiF('pelanggan', { status: 'Semua' }); f.q = q.q; f.rbm = q.rbm; f.status = q.status || 'Semua'; f.limit = 50; nav('pelanggan'); }
    else if (t === 'tagihan') { const f = uiF('tagihan', { status: 'Terbuka' }); f.q = q.q; f.status = !q.status || q.status === 'Belum Dibayar' || q.status === 'Sebagian' ? 'Terbuka' : q.status; f.limit = 50; nav('tagihan'); }
    else { uiF('talangan', { tab: 'Belum Lunas', sumber: 'Semua' }).tab = q.status === 'Lunas' ? 'Lunas' : 'Belum Lunas'; nav('talangan'); }
  },
  statusGo: function (el) { const f = uiF('pelanggan', { status: 'Semua' }); f.status = el.dataset.v; f.q = ''; f.limit = 50; nav('pelanggan'); },
  dayShift: function (el) { const f = uiF('tugas'); f.tanggal = addD(f.tanggal, +el.dataset.n); f.limit = 50; render(true); },
  lunasi: function () { const t = sisaP(S.form.idp); S.form.nominal = t; $$('[data-k=nominal]').forEach(function (i) { i.value = t.toLocaleString('id-ID'); }); syncForm(); },
  review: reviewForm, submitForm: submitForm,
  quick: function () { openModal(mHead('Catat Cepat') + '<div class="stack"><button class="li" data-act="quickGo" data-w="kunj"><span class="ic">' + ic('tasks') + '</span><span class="grow"><span class="t">Catat Kunjungan</span><span class="d" style="display:block">Pilih pelanggan, lalu isi hasil kunjungan</span></span>' + ic('arrow-right') + '</button><button class="li" data-act="quickGo" data-w="tal"><span class="ic">' + ic('wallet') + '</span><span class="grow"><span class="t">Catat Talangan Baru</span><span class="d" style="display:block">Dana yang Anda keluarkan lebih dulu</span></span>' + ic('arrow-right') + '</button><button class="li" data-act="quickGo" data-w="cic"><span class="ic">' + ic('receipt') + '</span><span class="grow"><span class="t">Catat Cicilan Talangan</span><span class="d" style="display:block">Pelanggan mengganti talangan</span></span>' + ic('arrow-right') + '</button></div>', { label: 'Catat cepat' }); },
  quickGo: function (el) { const w = el.dataset.w; closeModal(true); if (w === 'kunj') pickPelanggan('Pilih pelanggan', function (id) { closeModal(true); S.form = null; go('detail', { id: id }); }); else if (w === 'tal') ACT.newTalangan(); else nav('talangan'); },
  menuMore: function () { const L = isAdmin() ? [['talangan', 'wallet', 'Talangan'], ['notifikasi', 'chat', 'Notifikasi WA'], ['crm', 'headset', 'CRM Kontak'], ['pengguna', 'user', 'Pengguna'], ['pengaturan', 'settings', 'Pengaturan'], ['akun', 'user', 'Akun saya']] : [['pelanggan', 'users', 'Pelanggan'], ['tagihan', 'receipt', 'Tagihan'], ['talangan', 'wallet', 'Talangan'], ['akun', 'user', 'Akun saya']]; openModal(mHead('Menu') + '<div class="stack">' + L.map(function (x) { return '<button class="li" data-act="nav" data-v="' + x[0] + '"><span class="ic">' + ic(x[1]) + '</span><span class="grow t">' + x[2] + '</span>' + ic('arrow-right') + '</button>'; }).join('') + '<button class="li" data-act="logout"><span class="ic">' + ic('logout') + '</span><span class="grow t">Keluar</span></button></div>', { label: 'Menu' }); },
  newTalangan: function () { pickPelanggan('Talangan untuk siapa?', function (id) { talanganDlg(id); }, function (p) { return sisaP(p.id_pelanggan) > 0; }); },
  pickDo: function (el) { const cb = S._pick; if (cb) cb(el.dataset.id); },
  tfSave: function () {
    const t = S.tf, tot = sisaP(t.idp), n = Number(t.nominal) || 0, e = $('#e-tf');
    if (!(n > 0) || n > tot) { e.textContent = 'Nominal harus 1 s.d. ' + rp(tot) + '.'; return; } if (!t.jatuhTempo || t.jatuhTempo < todayS()) { e.textContent = 'Jatuh tempo wajib diisi.'; return; }
    const p = { reqId: t.reqId, idPelanggan: t.idp, nominal: n, sumber: t.sumber, jatuhTempo: t.jatuhTempo, tanggal: todayS(), catatan: t.catatan }; enqueue('talangan', p, optApply('talangan', p)); closeModal(true); toast('Talangan dicatat', 'ok'); nav('talangan');
  },
  cicilDlg: function (el) { cicilDlg(el.dataset.id); }, ccLunas: function () { const t = S.ix.tal[S.cc.id]; S.cc.nominal = t.sisa; $('#c-nom').value = t.sisa.toLocaleString('id-ID'); },
  ccSave: function () {
    const c = S.cc, t = S.ix.tal[c.id], n = Number(c.nominal) || 0, e = $('#e-cc'); if (!(n > 0) || n > t.sisa) { e.textContent = 'Nominal harus 1 s.d. ' + rp(t.sisa) + '.'; return; }
    const p = { reqId: c.reqId, talanganId: c.id, nominal: n, metode: c.metode }; enqueue('cicilan', p, optApply('cicilan', p)); closeModal(true); S.stack = [{ view: 'talangan', params: {}, y: 0 }]; S.view = 'bukti'; S.params = { req: p.reqId }; render(); window.scrollTo(0, 0); toast('Cicilan dicatat', 'ok');
  },
  pdf: async function (el) {
    const inv = findInv(); if (!inv || inv._tmp) return; const fmt = el.dataset.fmt, then = el.dataset.then; el.disabled = true; el.textContent = 'Menyiapkan PDF…';
    try { await getPdf(inv.no_invoice, fmt); toast(then === 'wa' ? 'Tautan siap. Tekan "Kirim via WhatsApp".' : 'PDF siap. Tekan tombol unduh.', 'ok'); } catch (e) { toast(e.message, 'err'); }
    if (S.view === 'bukti') render(true);
  },
  pdfPreview: function (el) { const inv = findInv(), r = S.pdf[inv.no_invoice + el.dataset.fmt]; if (!r) return; openModal(mHead('Pratinjau ' + inv.no_invoice) + (/^https:/.test(r.preview) ? '<iframe title="Pratinjau PDF" src="' + esc(r.preview) + '" style="width:100%;height:70vh;border:0;border-radius:12px;background:var(--subtle)"></iframe>' : '<p class="cap">Pratinjau tidak tersedia di mode demo.</p>') + '<a class="btn p block" style="margin-top:10px" target="_blank" rel="noopener" href="' + esc(r.download) + '">' + ic('download', 'sm') + 'Unduh PDF</a>', { wide: true, label: 'Pratinjau PDF' }); },
  batalDlg: function (el) {
    const adm = isAdmin(), no = el.dataset.no, tal = el.dataset.tal;
    reasonDlg(adm ? 'Batalkan transaksi' : 'Ajukan pembatalan', adm ? 'Saldo dikembalikan, transaksi tidak dihapus dan tercatat di log.' : 'Admin akan meninjau pengajuan Anda. Transaksi belum dibatalkan sampai Admin menyetujui.', adm ? 'Batalkan Transaksi' : 'Kirim Pengajuan', function (alasan, btn) {
      if (tal) return adminCall('batalTalangan', { talanganId: tal, alasan: alasan }, btn, function () { closeModal(); toast('Talangan dibatalkan', 'ok'); });
      return adminCall(adm ? 'batalkan' : 'ajukanBatal', { noInvoice: no, alasan: alasan }, btn, function () { closeModal(); toast(adm ? 'Transaksi dibatalkan' : 'Pengajuan terkirim ke Admin', 'ok'); });
    });
  },
  tolakDlg: function (el) { const no = el.dataset.no; reasonDlg('Tolak pengajuan', 'Berikan alasan penolakan.', 'Tolak', function (a, btn) { return adminCall('tolakBatal', { noInvoice: no, alasan: a }, btn, function () { closeModal(); toast('Pengajuan ditolak', 'ok'); }); }); },
  batalTalDlg: function (el) { const id = el.dataset.id, adm = isAdmin(); reasonDlg(adm ? 'Batalkan talangan' : 'Ajukan pembatalan talangan', adm ? 'Tagihan dikembalikan ke status terbuka.' : 'Admin akan meninjau pengajuan Anda.', adm ? 'Batalkan Talangan' : 'Kirim Pengajuan', function (a, btn) { return adminCall(adm ? 'batalTalangan' : 'ajukanBatal', adm ? { talanganId: id, alasan: a } : { talanganId: id, alasan: a }, btn, function () { closeModal(); toast(adm ? 'Talangan dibatalkan' : 'Pengajuan terkirim', 'ok'); }); }); },
  reasonGo: function () { const a = ($('#r-al').value || '').trim(); if (a.length < 5) { $('#e-r').textContent = 'Alasan minimal 5 karakter.'; return; } S._reason(a, $('#r-ok')); },
  expRiwayat: async function (el) {
    const f = el.dataset.f, d = riwayatData();
    if (f === 'pdf') { if (!S.online) return toast('Butuh koneksi untuk membuat PDF.', 'err'); toast('Membuat PDF…'); try { const r = await call('laporanPdf', { dari: d.r[0], sampai: d.r[1], billman_id: d.f.bm || '' }, { timeout: 90000 }); openModal(mHead('Laporan PDF') + '<p class="cap">' + r.jumlah + ' transaksi • total ' + rp(r.total) + '</p><a class="btn p block" target="_blank" rel="noopener" href="' + esc(r.url) + '">' + ic('download', 'sm') + 'Buka / Unduh PDF</a>', { label: 'Laporan PDF' }); } catch (e) { toast(e.message, 'err'); } return; }
    exportRows('riwayat_' + d.r[0] + '_' + d.r[1], ['Waktu', 'No. Bukti', 'ID Pelanggan', 'Pelanggan', 'Jenis', 'Metode', 'Nominal', 'Status', 'Petugas'], d.inv.map(function (i) { const s = invSnap(i); return [i.waktu, i.no_invoice, i.id_pelanggan, s.nama, i.jenis_transaksi, s.metode, i.nominal, i.status, userName(i.billman_id)]; }), f);
  },
  loadOlder: async function (el) { const d = riwayatData(); el.disabled = true; el.textContent = 'Memuat…'; try { const r = await call('riwayat', { from: d.r[0] }, { timeout: 60000 }); Object.keys(r.tables).forEach(function (n) { const have = {}; S.t[n].forEach(function (o) { have[o[PK[n]]] = 1; }); toObjs(r.tables[n]).forEach(function (o) { if (!have[o[PK[n]]]) S.t[n].push(o); }); }); S.ui.olderLoaded = true; reindex(); render(true); } catch (e) { toast(e.message, 'err'); render(true); } },
  savePin: async function () { const a = $('#p-lama').value, b = $('#p-baru').value, e = $('#e-pin'); e.textContent = ''; if (!/^\d{6}$/.test(a) || !/^\d{6}$/.test(b)) { e.textContent = 'PIN lama dan baru harus 6 digit angka.'; return; } try { const r = await call('gantiPin', { pinLama: a, pinBaru: b }); S.tok = r.token; LS.s('tok', S.tok); S.pinBawaan = false; toast('PIN berhasil diganti', 'ok'); render(true); } catch (x) { e.textContent = x.message; } },
  /* admin */
  addPel: function () { pelForm(null); }, editPel: function (el) { pelForm(S.ix.pel[el.dataset.id]); },
  savePel: function (el) { const g = function (i) { return $('#pf-' + i).value.trim(); }; adminCall('simpanPelanggan', { baru: el.dataset.new === '1', id_pelanggan: g('id'), nama: g('nama'), no_meter: g('meter'), no_langkah: g('langkah'), no_hp: g('hp'), rbm: g('rbm'), tarif: g('tarif'), daya: g('daya'), gardu: g('gardu'), tiang: g('tiang'), lat: g('lat'), lng: g('lng'), alamat: g('alamat'), billman_id: $('#pf-bm').value }, el, function () { closeModal(); toast('Pelanggan disimpan', 'ok'); }); },
  tambahTag: function (el) { const id = el.dataset.id; openModal(mHead('Tambah Tagihan') + '<div class="stack"><div class="field"><label for="tg-p">Periode (YYYY-MM)</label><input id="tg-p" class="input" value="' + todayS().slice(0, 7) + '"></div><div class="field"><label for="tg-n">Nominal</label><div class="money"><input id="tg-n" class="input num" inputmode="numeric"></div></div><div class="errtxt" id="e-m"></div><button class="btn p" data-act="saveTag" data-id="' + esc(id) + '">Simpan Tagihan</button></div>', { label: 'Tambah tagihan' }); },
  saveTag: function (el) { adminCall('tambahTagihan', { idPelanggan: el.dataset.id, periode: $('#tg-p').value, nominal: $('#tg-n').value }, el, function () { closeModal(); toast('Tagihan ditambahkan', 'ok'); }); },
  selAll: function (el) { const rows = aPelRows().slice(0, uiF('apel').limit); S.sel = S.sel || {}; rows.forEach(function (p) { if (el.checked) S.sel[p.id_pelanggan] = 1; else delete S.sel[p.id_pelanggan]; }); $$('[data-act=selOne]').forEach(function (c) { c.checked = el.checked; }); selBar(); },
  selOne: function (el) { S.sel = S.sel || {}; if (el.checked) S.sel[el.dataset.id] = 1; else delete S.sel[el.dataset.id]; selBar(); }, selClear: function () { S.sel = {}; render(true); },
  moveDlg: function () { openModal(mHead('Pindahkan ' + Object.keys(S.sel).length + ' pelanggan') + '<div class="stack"><div class="field"><label for="mv-bm">Billman tujuan</label><select id="mv-bm" class="select">' + bmOpts('', 'Pilih Billman…') + '</select></div><p class="cap">Tugas yang belum dikerjakan ikut dipindahkan.</p><div class="errtxt" id="e-m"></div><button class="btn p" data-act="moveGo">Pindahkan</button></div>', { label: 'Pindah pelanggan' }); },
  moveGo: function (el) { const b = $('#mv-bm').value; if (!b) return setErr('Pilih Billman tujuan.'); adminCall('pindahPelanggan', { ids: Object.keys(S.sel), billman_id: b }, el, function (r) { S.sel = {}; closeModal(); toast(r.jumlah + ' pelanggan dipindahkan', 'ok'); }); },
  expPel: function (el) { exportRows('pelanggan_' + todayS(), ['ID', 'Nama', 'Alamat', 'No. HP', 'RBM', 'Tarif', 'Daya', 'Billman', 'Sisa Tagihan', 'Status'], aPelRows().map(function (p) { return [p.id_pelanggan, p.nama, p.alamat, p.no_hp, p.rbm, p.tarif, p.daya, p.billman_id ? userName(p.billman_id) : '', sisaP(p.id_pelanggan), statusPel(p)]; }), el.dataset.f); },
  importDlg: function () { S.imp = { type: 'Pelanggan', data: null, res: null }; importDlg(); },
  impTemplate: function () { const d = IMP[S.imp.type]; exportRows('templat_' + S.imp.type.toLowerCase(), d.cols, [d.sample], 'csv'); },
  impRun: function (el) { runImport(el.dataset.dry === '1'); },
  impFail: function () { exportRows('baris_gagal_impor', ['Baris', 'ID', 'Alasan'], S.imp.res.daftar.map(function (x) { return [x.baris, x.id, x.alasan]; }), 'csv'); },
  tugasBuat: function (el) { const f = S.ui.atugas, ids = S.atCand.map(function (p) { return p.id_pelanggan; }); adminCall('buatTugas', { billman_id: f.bm, tanggal: f.tgl, hari: +f.hari, ids: ids }, el, function (r) { const h = r.hasil; toast(h.dibuat + ' tugas dibuat' + (h.dilewati ? ', ' + h.dilewati + ' sudah ada' : '') + (h.gagal.length ? ', ' + h.gagal.length + ' gagal' : ''), h.dibuat ? 'ok' : 'err'); }); },
  userAdd: function () { userForm(null); }, userEdit: function (el) { userForm(S.ix.user[el.dataset.id]); },
  userSave: function (el) { const id = el.dataset.id, p = { user_id: id || undefined, nama: $('#u-nama').value, no_hp: $('#u-hp').value, peran: $('#u-peran').value, status_aktif: $('#u-st').value, pin: $('#u-pin') ? $('#u-pin').value : '' }; adminCall('simpanUser', p, el, function (r) { if (r.pin) pinResult(p.nama, normHp(p.no_hp), r.pin); else { closeModal(); toast('Pengguna disimpan', 'ok'); } }); },
  userReset: async function (el) { const u = S.ix.user[el.dataset.id]; if (!await confirmBox('Reset PIN ' + u.nama + '?', 'PIN lama tidak berlaku lagi dan semua sesi pengguna ini akan keluar. PIN baru ditampilkan sekali.', 'Reset PIN', true)) return; try { const r = await call('resetPin', { user_id: u.user_id }); applyDelta(r); pinResult(u.nama, normHp(u.no_hp), r.pin); } catch (e) { toast(e.message, 'err'); } },
  userCabut: async function (el) { const u = S.ix.user[el.dataset.id]; if (!await confirmBox('Cabut sesi ' + u.nama + '?', 'Semua perangkat pengguna ini akan keluar dan harus masuk lagi.', 'Cabut sesi', true)) return; try { await call('cabutSesi', { user_id: u.user_id }); toast('Sesi dicabut', 'ok'); } catch (e) { toast(e.message, 'err'); } },
  keluarSemua: async function () { if (!await confirmBox('Keluar di semua perangkat?', 'Sesi Anda di semua perangkat akan berakhir.', 'Keluar semua', true)) return; try { await call('keluarSemua', {}); } catch (e) {} logout(true); },
  kirimBukti: async function (el) { el.disabled = true; try { const r = await call('kirimBukti', { noInvoice: el.dataset.no }); toast('Bukti dijadwalkan terkirim lewat WhatsApp', 'ok'); } catch (e) { toast(e.message, 'err'); el.disabled = false; } },
  installPwa: function () { PWA.pasang(); },
  cfgSave: function (el) { const p = {}; ['APP_NAME', 'NAMA_KANTOR', 'ALAMAT_KANTOR', 'KONTAK_KANTOR', 'DISCLAIMER_BUKTI', 'EMAIL_RINGKASAN', 'TESTIMONI_TEKS', 'TESTIMONI_NAMA'].forEach(function (k) { p[k] = $('#cf-' + k).value; }); adminCall('simpanConfig', p, el, function (r) { S.cfg = r.config; applyBrand(); toast('Pengaturan disimpan', 'ok'); }); }
};
function selBar() { const n = Object.keys(S.sel || {}).length, b = $('#selbar'); if (b) { b.hidden = !n; $('#seln').textContent = n + ' dipilih'; } }
const moneyIn = function (el) { const raw = el.value.replace(/\D/g, ''); el.value = raw ? Number(raw).toLocaleString('id-ID') : ''; return raw ? Number(raw) : 0; };
const INP = {
  q: function (el) { const k = el.dataset.k, f = uiF(k); f.q = el.value; f.limit = 50; refreshList(k); },
  cari: function (el) { S.ui.cari[el.dataset.k] = el.value; },
  tglTugas: function (el) { if (!el.value) return; const f = uiF('tugas'); f.tanggal = el.value; f.limit = 50; render(true); },
  hasil: function (el) { S.form.hasil = el.value; const t = sisaP(S.form.idp); if ((el.value === 'Dibayar' || el.value === 'Ditalangi') && !S.form.nominal) { S.form.nominal = t; $$('[data-k=nominal]').forEach(function (i) { i.value = t.toLocaleString('id-ID'); }); } syncForm(); },
  metode: function (el) { S.form.metode = el.value; syncForm(); },
  nom: function (el) { S.form.nominal = moneyIn(el); $$('[data-k=nominal]').forEach(function (i) { if (i !== el) i.value = el.value; }); syncForm(); },
  fld: function (el) { S.form[el.dataset.k] = el.value; },
  foto: async function (el) { const k = el.dataset.k, f = el.files && el.files[0]; if (!f) { S.form[k] = ''; return; } try { S.form[k] = await compressImage(f); const pv = $('#pv-' + k); if (pv) pv.innerHTML = '<img alt="Pratinjau foto" src="' + S.form[k] + '" style="max-width:160px;border-radius:10px;margin-top:8px">'; } catch (e) { toast('Foto tidak dapat dibaca.', 'err'); } },
  pickQ: function (el) { const l = $('#pickL'); if (l) l.innerHTML = S._pickList(el.value); },
  tfNom: function (el) { S.tf.nominal = moneyIn(el); }, tfFld: function (el) { S.tf[el.dataset.k] = el.value; }, ccNom: function (el) { S.cc.nominal = moneyIn(el); }, ccMet: function (el) { S.cc.metode = el.value; },
  talBm: function (el) { uiF('talangan').bm = el.value; render(true); },
  rwFld: function (el) { uiF('riwayat')[el.dataset.k] = el.value; render(true); }, rwJenis: function (el) { uiF('riwayat').jenis = el.value; render(true); }, rwBm: function (el) { uiF('riwayat').bm = el.value; render(true); }, rwBatal: function (el) { uiF('riwayat').batal = el.checked; render(true); },
  apelF: function (el) { const f = uiF('apel'); f[el.dataset.k] = el.value; f.limit = 50; refreshList('apel'); },
  atF: function (el) { const f = uiF('atugas'); f[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; render(true); },
  impType: function (el) { S.imp = { type: el.value, data: null, res: null }; importDlg(); },
  impFile: async function (el) { const f = el.files && el.files[0]; if (!f) return; try { const grid = await readImportFile(f); if (grid.length < 2) throw new Error('File kosong atau tidak memiliki baris data.'); S.imp.data = mapImport(S.imp.type, grid); S.imp.name = f.name; S.imp.res = null; importDlg(); } catch (e) { setErr(e.message); } }
};
Object.assign(ACT, window.NOTIF_ACT || {});
Object.assign(INP, window.NOTIF_INP || {});
INP.lgHp = loginMode;
document.addEventListener('click', function (ev) {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  if (el.tagName === 'INPUT' && el.type === 'checkbox') return;
  const fn = ACT[el.dataset.act]; if (fn) { if (el.tagName === 'A') return; ev.preventDefault && el.tagName !== 'A' && el.type !== 'checkbox' && ev.preventDefault(); fn(el, ev); }
});
document.addEventListener('change', function (ev) { const el = ev.target; if (el.matches && el.matches('input[type=checkbox][data-act]')) { const fn = ACT[el.dataset.act]; if (fn) fn(el, ev); return; } if (el.matches && el.matches('input[type=file][data-in], select[data-in], input[type=radio][data-in], input[type=checkbox][data-in], input[type=date][data-in]')) { const fn = INP[el.dataset.in]; if (fn) fn(el, ev); } });
document.addEventListener('input', function (ev) { const el = ev.target; if (el.matches && el.matches('input[data-in]:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=date]), textarea[data-in]')) { const fn = INP[el.dataset.in]; if (fn) fn(el, ev); } });
document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Escape' && $('.ov')) closeModal();
  if (ev.key === 'Enter' && ev.target.id === 'lg-pin') doLogin();
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('tr.clk[data-act]')) { ev.preventDefault(); ACT[ev.target.dataset.act](ev.target, ev); }
});
window.addEventListener('online', function () { S.online = true; updateNet(); flush().then(function () { doSync(false); }); });
window.addEventListener('offline', function () { S.online = false; updateNet(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden && S.tok) { flush(); doSync(false); } });

/* ================================== BOOT ================================== */
(function boot() {
  const th = LS.g('theme') || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); document.documentElement.dataset.theme = th;
  S.outbox = LS.g('outbox') || []; S.failed = LS.g('failed') || []; S.pinBawaan = !!LS.g('pinb');
  const tok = LS.g('tok'), me = LS.g('me');
  if (tok && me && Api.siap()) { S.tok = tok; S.me = me; const d = LS.g('data'); if (d && d.u === me.user_id && d.t) hydrate(d); enterApp(); }
  else showLogin();
  updateNet();
  PWA.mulai();
})();
