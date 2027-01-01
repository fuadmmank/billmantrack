
/* ============================ KOMPONEN BERSAMA ============================ */
const pageHead = function (title, sub, act, withBack) {
  return '<div class="pagehead"><div class="row">' + (withBack ? '<button type="button" class="back" data-act="back" aria-label="Kembali">' + ic('arrow-left') + '</button>' : '') + '<div><h1 class="h2">' + esc(title) + '</h1>' + (sub ? '<p class="cap">' + sub + '</p>' : '') + '</div></div>' + (act ? '<div class="row wrapx">' + act + '</div>' : '') + '</div>';
};
const emptyBox = function (icon, t, d, cta) { return '<div class="empty card pad"><div class="ic">' + ic(icon, 'lg') + '</div><p class="h4" style="color:var(--ink)">' + esc(t) + '</p><p class="cap" style="margin:4px 0 ' + (cta ? 12 : 0) + 'px">' + esc(d || '') + '</p>' + (cta || '') + '</div>'; };
const chipRow = function (key, opts, cur, counts) { return '<div class="chips" role="group">' + opts.map(function (o) { return '<button type="button" class="chip" aria-pressed="' + (cur === o) + '" data-act="chip" data-k="' + key + '" data-v="' + esc(o) + '">' + esc(o) + (counts && counts[o] != null ? ' <span class="n">' + counts[o] + '</span>' : '') + '</button>'; }).join('') + '</div>'; };
const moreBtn = function (key, shown, total) { return shown < total ? '<div class="center" style="margin-top:12px"><button class="btn o" data-act="more" data-k="' + key + '">Tampilkan lebih banyak (' + (total - shown) + ')</button></div>' : ''; };
const uiF = function (k, d) { return S.ui[k] || (S.ui[k] = Object.assign({ q: '', limit: 50 }, d || {})); };
const matchQ = function (p, q) { if (!q) return true; q = q.toLowerCase(); return (p.nama + ' ' + p.id_pelanggan + ' ' + p.alamat + ' ' + p.no_meter + ' ' + p.rbm + ' ' + p.no_hp).toLowerCase().indexOf(q) > -1; };
const searchField = function (key, ph, val) { return '<div class="field" style="flex:1;min-width:200px"><label class="sr" for="q-' + key + '">Cari</label><div style="position:relative"><span style="position:absolute;left:14px;top:14px;color:var(--soft)">' + ic('search') + '</span><input id="q-' + key + '" class="input" style="padding-left:44px" type="search" data-in="q" data-k="' + key + '" placeholder="' + esc(ph) + '" value="' + esc(val) + '" autocomplete="off"></div></div>'; };
const pelRow = function (p, extra) {
  const st = statusPel(p), s = sisaP(p.id_pelanggan);
  return '<button type="button" class="li" data-act="open" data-id="' + esc(p.id_pelanggan) + '"' + (extra && extra.tg ? ' data-tg="' + esc(extra.tg) + '"' : '') + '><span class="ic">' + ic(st === 'Lunas' ? 'check-circle' : 'user') + '</span><span class="grow"><span class="t" style="display:block">' + esc(p.nama) + '</span><span class="d" style="display:block">' + esc(p.id_pelanggan) + ' • ' + esc(p.alamat) + '</span><span class="d" style="display:block">RBM ' + esc(p.rbm || '-') + (extra && extra.note ? ' • ' + esc(extra.note) : '') + '</span></span><span style="text-align:right;display:flex;flex-direction:column;gap:5px;align-items:flex-end">' + badge(extra && extra.status ? extra.status : st) + '<b class="num">' + (s ? rp(s) : '') + '</b></span></button>';
};

/* ================================ BERANDA ================================= */
const TABS = [['tugas', 'tasks', 'Tugas'], ['pelanggan', 'users', 'Pelanggan'], ['tagihan', 'receipt', 'Tagihan'], ['talangan', 'wallet', 'Talangan']];
function stat4() {
  const out = { Menunggak: { n: 0, v: 0 }, 'Janji Bayar': { n: 0, v: 0 }, Ditalangi: { n: 0, v: 0 }, Lunas: { n: 0, v: 0 } };
  S.t.Pelanggan.forEach(function (p) {
    const s = statusPel(p), k = s === 'Belum Dibayar' ? 'Menunggak' : s;
    if (!out[k]) return; out[k].n++;
    out[k].v += k === 'Ditalangi' ? sum((S.ix.talByPel[p.id_pelanggan] || []).filter(talAktif), function (t) { return t.sisa; }) : (k === 'Lunas' ? 0 : sisaP(p.id_pelanggan));
  });
  const m0 = todayS().slice(0, 7) + '-01'; out.Lunas.v = sum(sumInv(m0, todayS()), function (i) { return i.nominal; });
  return out;
}
V.beranda = {
  render: function () {
    const today = todayS(), tg = S.t.Tugas.filter(function (t) { return t.tanggal === today; }), done = tg.filter(function (t) { return t.status_kunjungan !== 'Belum Dikunjungi'; }).length;
    const pct = tg.length ? Math.round(done / tg.length * 100) : 0, tertagih = sum(sumInv(today, today), function (i) { return i.nominal; });
    const q = S.ui.cari || (S.ui.cari = { tab: 'tugas', q: '', rbm: '', tanggal: today, status: '' });
    const rbms = Array.from(new Set(S.t.Pelanggan.map(function (p) { return p.rbm; }).filter(Boolean))).sort();
    const stOpts = { tugas: ['Belum Dikunjungi', 'Janji Bayar', 'Menunggak', 'Ditalangi', 'Lunas', 'Rumah Kosong'], pelanggan: ['Menunggak', 'Janji Bayar', 'Ditalangi', 'Lunas', 'Belum Dibayar'], tagihan: ['Belum Dibayar', 'Sebagian', 'Ditalangi', 'Lunas'], talangan: ['Belum Lunas', 'Cicil', 'Lunas'] }[q.tab];
    const prior = tg.filter(function (t) { return t.status_kunjungan === 'Belum Dikunjungi'; }).sort(function (a, b) { return sisaP(b.id_pelanggan) - sisaP(a.id_pelanggan) || openTag(b.id_pelanggan).length - openTag(a.id_pelanggan).length; }).slice(0, 4);
    const s4 = stat4(), nama = esc((S.me.nama || '').split(' ')[0]);
    const hot = [['Menunggak', 'alert', 'Pelanggan menunggak', 'Total tunggakan'], ['Janji Bayar', 'clock', 'Pelanggan janji bayar', 'Total janji'], ['Ditalangi', 'wallet', 'Pelanggan ditalangi', 'Talangan aktif'], ['Lunas', 'check-circle', 'Pelanggan lunas', 'Tertagih bulan ini']];
    return (S.pinBawaan ? '<div class="netbar" style="background:#B45309">' + ic('key', 'sm') + 'PIN Anda masih PIN bawaan. <button type="button" data-act="nav" data-v="akun" style="color:#fff;text-decoration:underline;font-weight:700;min-height:32px">Ganti sekarang</button></div>' : '') +
      '<section class="hero"><svg class="art" viewBox="0 0 1280 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M700 500 L900 250 L1000 330 L1120 200 L1280 330 L1280 500Z" fill="#fff" opacity=".18"/><path d="M820 500 L1020 330 L1160 420 L1280 300V500Z" fill="#fff" opacity=".22"/><path d="M880 70 L1190 20 L1030 190 L990 140Z" fill="#fff"/><path d="M880 70 L990 140 L960 200Z" fill="#fff" opacity=".7"/><path d="M1190 20 L1030 190 L1060 100Z" fill="#CFE3FF"/><path d="M840 200 C790 240 730 170 680 215" stroke="#fff" stroke-width="3" stroke-dasharray="8 9" fill="none" opacity=".75" stroke-linecap="round"/><ellipse cx="260" cy="420" rx="260" ry="60" fill="#fff" opacity=".16"/><ellipse cx="520" cy="440" rx="200" ry="44" fill="#fff" opacity=".14"/></svg>' +
      '<div class="in"><p class="hand" style="font-size:26px">Halo, ' + nama + '</p><h1 class="h1">TAGIH TENANG,<br>CATAT RAPI</h1><p class="sub" style="margin-top:6px">' + done + ' dari ' + tg.length + ' kunjungan hari ini selesai</p><p class="lead">Tertagih hari ini <b>' + rp(tertagih) + '</b>. Semua catatan aman di ponsel dan tersinkron otomatis.</p><div class="bar" style="max-width:360px;background:rgba(255,255,255,.28);margin-bottom:18px" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%;background:#fff"></i></div><button class="btn w" data-act="nav" data-v="tugas">Mulai Tugas Hari Ini ' + ic('arrow-right', 'sm') + '</button></div></section>' +
      '<div class="searchbox"><div class="card"><div class="tabs" role="tablist">' + TABS.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (q.tab === t[0]) + '" data-act="ctab" data-v="' + t[0] + '">' + ic(t[1], 'sm') + t[2] + '</button>'; }).join('') + '</div>' +
      '<div class="sgrid"><div class="field" style="grid-column:1/-1;grid-column:span 2"><label for="c-q">Cari ID / nama / alamat</label><input id="c-q" class="input" data-in="cari" data-k="q" value="' + esc(q.q) + '" placeholder="Mis. 5312098… atau Budi"></div>' +
      '<div class="field"><label for="c-rbm">Blok / RBM</label><select id="c-rbm" class="select" data-in="cari" data-k="rbm"><option value="">Semua</option>' + rbms.map(function (r) { return '<option' + (q.rbm === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select></div>' +
      (q.tab === 'tugas' ? '<div class="field"><label for="c-tgl">Tanggal</label><input id="c-tgl" type="date" class="input" data-in="cari" data-k="tanggal" value="' + esc(q.tanggal) + '"></div>' : '<div class="field"><label for="c-bm">Billman</label><select id="c-bm" class="select" disabled><option>' + esc(S.me.nama) + '</option></select></div>') +
      '<div class="field"><label for="c-st">Status</label><select id="c-st" class="select" data-in="cari" data-k="status"><option value="">Semua</option>' + stOpts.map(function (r) { return '<option' + (q.status === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select></div>' +
      '<button class="btn p" style="grid-column:1/-1" data-act="cari">' + ic('search', 'sm') + 'Cari</button></div></div></div>' +
      '<div class="wrap">' +
      '<div class="grid g4 keep" style="margin-top:18px">' + [['plane', 'Catat Cepat', 'Satu form untuk kunjungan, bayar, janji, talangan.'], ['shield', 'Data Aman', 'PIN, hak akses per peran, jejak aktivitas.'], ['headset', 'Bukti Instan', 'PDF & tautan WhatsApp untuk pelanggan.'], ['briefcase', 'Tetap Jalan Offline', 'Tanpa sinyal tetap bisa input, terkirim nanti.']].map(function (f) { return '<div class="card feat"><span class="ic">' + ic(f[0], 'lg') + '</span><div><div class="t">' + f[1] + '</div><div class="d">' + f[2] + '</div></div></div>'; }).join('') + '</div>' +
      '<section class="sec card pad" aria-labelledby="h-prior"><div class="head"><h2 class="h3" id="h-prior" style="color:var(--link)">TUGAS PRIORITAS HARI INI</h2><button class="link" data-act="nav" data-v="tugas">Lihat semua tugas ' + ic('arrow-right', 'sm') + '</button></div>' +
      (prior.length ? '<div class="grid g4 keep">' + prior.map(function (t) { const p = S.ix.pel[t.id_pelanggan]; if (!p) return ''; return '<button type="button" class="card tcard" data-act="open" data-id="' + esc(p.id_pelanggan) + '" data-tg="' + esc(t.tugas_id) + '"><div class="top"><div class="h4">' + esc(p.nama) + '</div><div class="cap">' + ic('pin', 'sm') + ' ' + esc(p.alamat) + '</div></div><div class="body"><div class="cap">' + openTag(p.id_pelanggan).length + ' periode • RBM ' + esc(p.rbm) + '</div><div class="row sp" style="margin-top:6px"><div><div class="amt num">' + rp(sisaP(p.id_pelanggan)) + '</div><div class="cap">Sisa tagihan</div></div><span class="round">' + ic('arrow-right', 'sm') + '</span></div></div></button>'; }).join('') + '</div>' : emptyBox('check-circle', tg.length ? 'Semua tugas hari ini sudah dikunjungi' : 'Belum ada tugas hari ini', tg.length ? 'Kerja bagus! Cek riwayat untuk rekap Anda.' : 'Tugas dibagikan oleh Admin. Tarik ke bawah atau tunggu sinkronisasi.')) + '</section>' +
      '<section class="sec" aria-labelledby="h-st"><div class="head"><h2 class="h3" id="h-st" style="color:var(--link)">STATUS &amp; NOMINAL</h2></div><div class="grid g4 keep" style="padding-top:8px">' + hot.map(function (h, i) { const d = s4[h[0]]; return '<div class="card scard' + (i === 0 ? ' hot' : '') + '">' + (i === 0 ? '<span class="ribbon">Paling Mendesak</span>' : '') + '<div class="row">' + badge(h[0]) + '</div><div class="amt num" style="margin-top:10px;color:var(--ink)">' + rp(d.v) + '</div><div class="cap">' + h[3] + '</div><ul class="checks"><li>' + ic('check-circle', 'sm') + '<span>' + d.n + ' ' + h[2].toLowerCase() + '</span></li><li>' + ic('check-circle', 'sm') + '<span>Data terkini dari sinkronisasi</span></li></ul><button class="btn ' + (i === 0 ? 'p' : 'o') + ' block sm" data-act="statusGo" data-v="' + h[0] + '">Lihat daftar</button></div>'; }).join('') + '</div></section>' +
      '<section class="sec card pad"><div class="head"><h2 class="h3" style="color:var(--link);margin:0 auto">CARA KERJA</h2></div><div class="steps">' + [['Buka tugas hari ini', 'Daftar kunjungan terurut prioritas.'], ['Kunjungi &amp; catat', 'Bayar, janji, tunggak, atau talangan.'], ['Konfirmasi', 'Periksa nominal sebelum disimpan.'], ['Kirim bukti', 'PDF &amp; WhatsApp ke pelanggan.']].map(function (s, i) { return '<div class="step"><span class="n">' + (i + 1) + '</span><div><div class="h4">' + s[0] + '</div><div class="cap">' + s[1] + '</div></div></div>'; }).join('') + '</div></section>' + statsBand() + '</div>' + footerHtml();
  },
  after: function () { }
};
function statsBand() {
  const st = S.stats || {}, c = S.cfg || {}, today = todayS(), tg = S.t.Tugas.filter(function (t) { return t.tanggal === today; }), done = tg.filter(function (t) { return t.status_kunjungan !== 'Belum Dikunjungi'; }).length;
  const stat = function (ico, v, l) { return '<div class="stat">' + ic(ico, 'xl') + '<div><b class="num">' + v + '</b><span>' + l + '</span></div></div>'; };
  return '<section class="sec"><div class="band"><div class="grid g3" style="align-items:center"><div class="grid g2 keep" style="grid-column:span 2">' + stat('users', (st.pelanggan || 0).toLocaleString('id-ID'), 'Pelanggan terdaftar') + stat('user', st.billman || 0, 'Billman aktif') + stat('file', (st.bukti || 0).toLocaleString('id-ID'), 'Bukti diterbitkan') + stat('check-circle', (tg.length ? Math.round(done / tg.length * 100) : 0) + '%', 'Selesai hari ini') + '</div>' +
    '<div class="quote">' + (c.TESTIMONI_TEKS ? '<div class="hand" style="font-size:26px;line-height:1">“</div><p>' + esc(c.TESTIMONI_TEKS) + '</p><p class="cap" style="color:#fff;opacity:.9;margin-top:8px">— ' + esc(c.TESTIMONI_NAMA || 'Pengguna') + '</p>' : '<p><b>Kutipan pengguna</b></p><p class="cap" style="color:#fff;opacity:.9">Belum ada kutipan. Admin dapat menambahkan kutipan nyata di Pengaturan setelah masa uji coba.</p>') + '</div></div></div></section>';
}
function footerHtml() { return '<footer class="footer"><div class="in"><div><b style="color:#fff">' + esc(S.cfg.APP_NAME || 'BillmanTrack') + '</b><br>Aplikasi operasional penagihan lapangan.</div><div>' + esc(S.cfg.NAMA_KANTOR || '') + (S.cfg.KONTAK_KANTOR ? '<br>' + esc(S.cfg.KONTAK_KANTOR) : '') + '<br><span style="opacity:.8">Bukan aplikasi resmi PLN.</span></div></div></footer>'; }

/* ================================== TUGAS ================================= */
const ST_T = ['Semua', 'Belum Dikunjungi', 'Janji Bayar', 'Menunggak', 'Ditalangi', 'Lunas', 'Rumah Kosong'];
function tugasList() {
  const f = uiF('tugas', { status: 'Semua', tanggal: todayS() });
  const all = S.t.Tugas.filter(function (t) { return t.tanggal === f.tanggal && (!isAdmin() || !f.bm || t.billman_id === f.bm); });
  const stOf = function (t) { return t.status_kunjungan === 'Tertagih' ? 'Lunas' : t.status_kunjungan; };
  const rows = all.filter(function (t) { const p = S.ix.pel[t.id_pelanggan]; return p && matchQ(p, f.q) && (f.rbm ? p.rbm === f.rbm : true) && (f.status === 'Semua' || stOf(t) === f.status); }).sort(function (a, b) { const ad = a.status_kunjungan === 'Belum Dikunjungi' ? 0 : 1, bd = b.status_kunjungan === 'Belum Dikunjungi' ? 0 : 1; return ad - bd || b.prioritas - a.prioritas || (S.ix.pel[a.id_pelanggan].no_langkah > S.ix.pel[b.id_pelanggan].no_langkah ? 1 : -1); });
  return { all: all, rows: rows, stOf: stOf };
}
V.tugas = {
  render: function () {
    const f = uiF('tugas', { status: 'Semua', tanggal: todayS() }), r = tugasList(), cnt = { Semua: r.all.length };
    r.all.forEach(function (t) { const k = r.stOf(t); cnt[k] = (cnt[k] || 0) + 1; });
    const done = r.all.filter(function (t) { return t.status_kunjungan !== 'Belum Dikunjungi'; }).length, pct = r.all.length ? Math.round(done / r.all.length * 100) : 0;
    return '<div class="wrap">' + pageHead('Daftar Tugas', tgl(f.tanggal) + (f.tanggal === todayS() ? ' (hari ini)' : ''), '<button class="btn o sm" data-act="dayShift" data-n="-1" aria-label="Hari sebelumnya">' + ic('arrow-left', 'sm') + '</button><input type="date" class="input" style="width:auto;min-height:44px" data-in="tglTugas" value="' + esc(f.tanggal) + '" aria-label="Pilih tanggal"><button class="btn o sm" data-act="dayShift" data-n="1" aria-label="Hari berikutnya">' + ic('arrow-right', 'sm') + '</button>') +
      '<div class="card pad-sm" style="margin-bottom:12px"><div class="row sp" style="margin-bottom:6px"><b>' + done + ' dari ' + r.all.length + ' selesai</b><span class="cap">' + pct + '%</span></div><div class="bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="row wrapx" style="margin-bottom:6px">' + searchField('tugas', 'Cari nama, ID, alamat…', f.q) + '</div>' + chipRow('tugasStatus', ST_T, f.status, cnt) + '<div id="lst" class="stack">' + tugasItems(r, f) + '</div></div>';
  }
};
function tugasItems(r, f) {
  if (!r.rows.length) return emptyBox('tasks', r.all.length ? 'Tidak ada tugas yang cocok' : 'Belum ada tugas pada tanggal ini', r.all.length ? 'Ubah kata kunci atau filter status.' : 'Admin membagikan tugas lewat menu Pembagian Tugas.');
  return r.rows.slice(0, f.limit).map(function (t, i) { const p = S.ix.pel[t.id_pelanggan]; return pelRow(p, { tg: t.tugas_id, status: t.status_kunjungan === 'Belum Dikunjungi' ? statusPel(p) === 'Lunas' ? 'Belum Dikunjungi' : 'Belum Dikunjungi' : t.status_kunjungan, note: 'Langkah ' + (p.no_langkah || '-') }); }).join('') + moreBtn('tugas', Math.min(f.limit, r.rows.length), r.rows.length);
}

/* ============================ PELANGGAN & TAGIHAN ========================= */
const ST_P = ['Semua', 'Menunggak', 'Belum Dibayar', 'Janji Bayar', 'Ditalangi', 'Lunas'];
function pelList(f) { return S.t.Pelanggan.filter(function (p) { return matchQ(p, f.q) && (f.rbm ? p.rbm === f.rbm : true) && (!f.status || f.status === 'Semua' || statusPel(p) === f.status); }).sort(function (a, b) { return sisaP(b.id_pelanggan) - sisaP(a.id_pelanggan); }); }
V.pelanggan = {
  render: function () {
    const f = uiF('pelanggan', { status: 'Semua' }), cnt = { Semua: S.t.Pelanggan.length };
    S.t.Pelanggan.forEach(function (p) { const k = statusPel(p); cnt[k] = (cnt[k] || 0) + 1; });
    return '<div class="wrap">' + pageHead('Pelanggan Saya', S.t.Pelanggan.length + ' pelanggan dalam binaan Anda') + '<div class="row wrapx" style="margin-bottom:6px">' + searchField('pelanggan', 'Cari nama, ID, meter, alamat…', f.q) + '</div>' + chipRow('pelStatus', ST_P, f.status, cnt) + '<div id="lst" class="stack">' + pelItems(f) + '</div></div>';
  }
};
function pelItems(f) { const rows = pelList(f); return rows.length ? rows.slice(0, f.limit).map(function (p) { return pelRow(p); }).join('') + moreBtn('pelanggan', Math.min(f.limit, rows.length), rows.length) : emptyBox('users', 'Pelanggan tidak ditemukan', 'Coba kata kunci lain atau ubah filter status.'); }
const ST_TG = ['Terbuka', 'Semua', 'Ditalangi', 'Lunas'];
V.tagihan = {
  render: function () {
    const f = uiF('tagihan', { status: 'Terbuka' });
    return '<div class="wrap">' + pageHead('Tagihan', 'Per periode, diurutkan dari yang terlama') + '<div class="row wrapx" style="margin-bottom:6px">' + searchField('tagihan', 'Cari pelanggan…', f.q) + '</div>' + chipRow('tagStatus', ST_TG, f.status) + '<div id="lst">' + tagItems(f) + '</div></div>';
  }
};
function tagItems(f) {
  const rows = S.t.Tagihan.filter(function (t) { const p = S.ix.pel[t.id_pelanggan]; if (!p || !matchQ(p, f.q)) return false; return f.status === 'Semua' || (f.status === 'Terbuka' ? isOpen(t) : t.status === f.status); }).sort(function (a, b) { return a.periode < b.periode ? -1 : (a.periode > b.periode ? 1 : 0); });
  if (!rows.length) return emptyBox('receipt', 'Tidak ada tagihan', 'Tidak ada tagihan pada filter ini.');
  return '<div class="card tblw"><table class="tbl"><thead><tr><th>Pelanggan</th><th>Periode</th><th class="r">Nominal</th><th class="r">Sisa</th><th>Status</th></tr></thead><tbody>' + rows.slice(0, f.limit).map(function (t) { const p = S.ix.pel[t.id_pelanggan]; return '<tr class="clk" tabindex="0" data-act="open" data-id="' + esc(p.id_pelanggan) + '"><td><b>' + esc(p.nama) + '</b><br><span class="cap">' + esc(p.id_pelanggan) + '</span></td><td>' + perLbl(t.periode) + '</td><td class="r num">' + rp(t.nominal) + '</td><td class="r num"><b>' + rp(t.sisa) + '</b></td><td>' + badge(t.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' + moreBtn('tagihan', Math.min(f.limit, rows.length), rows.length);
}

/* ============================ DETAIL + FORM KUNJUNGAN ===================== */
V.detail = {
  live: false,
  render: function () {
    const p = S.ix.pel[S.params.id]; if (!p) return '<div class="wrap">' + emptyBox('alert', 'Pelanggan tidak ditemukan', 'Data mungkin sudah dipindahkan.', '<button class="btn p" data-act="back">Kembali</button>') + '</div>';
    if (!S.form || S.form.idp !== p.id_pelanggan) S.form = { reqId: newReq(), idp: p.id_pelanggan, tugasId: S.params.tg || '', hasil: '', nominal: '', metode: 'Tunai', catatan: '', tanggalJanji: '', sumber: 'Petugas', jatuhTempo: addD(todayS(), 14), foto: '', fotoTf: '' };
    const f = S.form, op = openTag(p.id_pelanggan), tot = sisaP(p.id_pelanggan), tags = (S.ix.tagBy[p.id_pelanggan] || []).slice().reverse().slice(0, 6);
    const kj = S.t.Kunjungan.filter(function (k) { const t = S.ix.tug[k.tugas_id]; return t && t.id_pelanggan === p.id_pelanggan; }).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }).slice(0, 3);
    const tl = (S.ix.talByPel[p.id_pelanggan] || []).filter(talAktif);
    const fact = function (l, v) { return '<div class="fact"><div class="l">' + l + '</div><div class="v">' + (v ? esc(v) : '-') + '</div></div>'; };
    const hasilOpts = [['Dibayar', 'check-circle'], ['Janji Bayar', 'clock'], ['Menunggak', 'alert'], ['Ditalangi', 'wallet'], ['Rumah Kosong', 'home-off']];
    const canAct = op.length > 0;
    return '<div class="wrap">' + pageHead('Detail Pelanggan', null, null, true) +
      '<div class="card cust"><div class="row sp wrapx"><div><div class="h2">' + esc(p.nama) + '</div><div class="cap">ID ' + esc(p.id_pelanggan) + '</div></div>' + badge(statusPel(p)) + '</div><div class="facts">' + fact('No. Meter', p.no_meter) + fact('Tarif / Daya', (p.tarif || '-') + ' / ' + (p.daya || '-')) + fact('RBM / Langkah', (p.rbm || '-') + ' / ' + (p.no_langkah || '-')) + fact('Gardu / Tiang', (p.gardu || '-') + ' / ' + (p.tiang || '-')) + '</div>' +
      '<div class="fact"><div class="l">Alamat</div><div class="v">' + esc(p.alamat || '-') + '</div></div><div class="row wrapx">' + (p.no_hp ? '<a class="btn o sm" href="tel:' + esc(p.no_hp) + '">' + ic('phone', 'sm') + esc(p.no_hp) + '</a><a class="btn o sm" target="_blank" rel="noopener" href="' + waLink(p.no_hp, 'Halo ' + p.nama + ', kami petugas penagihan listrik.') + '">' + ic('chat', 'sm') + 'WhatsApp</a>' : '<span class="cap">Nomor HP pelanggan belum ada</span>') + (p.lat !== '' && p.lng !== '' ? '<a class="btn o sm" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + p.lat + ',' + p.lng + '">' + ic('pin', 'sm') + 'Buka Peta</a>' : '') + '</div></div>' +
      '<div class="sisa" style="margin-top:14px"><div class="cap" style="color:#fff;opacity:.9">Sisa tagihan (' + op.length + ' periode)</div><div class="v num">' + rp(tot) + '</div><div class="cap" style="color:#fff;opacity:.9">' + (op.length ? op.map(function (t) { return perLbl(t.periode); }).join(', ') : 'Tidak ada tagihan terbuka') + '</div></div>' +
      (tl.length ? '<div class="card pad-sm" style="margin-top:12px">' + badge('Ditalangi') + ' <span class="cap">Talangan aktif ' + rp(sum(tl, function (t) { return t.sisa; })) + ' — catat cicilannya di menu Talangan.</span></div>' : '') +
      '<div class="card pad" style="margin-top:14px"><h2 class="h3" style="margin-bottom:10px">Hasil Kunjungan</h2>' + (canAct ? '' : '<p class="cap" style="margin-bottom:10px">Tidak ada tagihan terbuka. Anda masih dapat mencatat hasil kunjungan non-uang.</p>') +
      '<div id="fm" class="stack"><div class="seg hasil" role="radiogroup" aria-label="Hasil kunjungan">' + hasilOpts.map(function (h) { const off = !canAct && (h[0] === 'Dibayar' || h[0] === 'Ditalangi'); return '<label><input type="radio" name="hasil" value="' + h[0] + '" data-in="hasil"' + (f.hasil === h[0] ? ' checked' : '') + (off ? ' disabled' : '') + '><span' + (off ? ' style="opacity:.45"' : '') + '>' + ic(h[1], 'sm') + h[0] + '</span></label>'; }).join('') + '</div><div class="errtxt" id="e-hasil"></div>' +
      '<div id="s-bayar" hidden class="stack"><div class="field"><label for="f-nom">Nominal diterima</label><div class="money"><input id="f-nom" class="input num" inputmode="numeric" data-in="nom" data-k="nominal" placeholder="0" autocomplete="off" value="' + (f.nominal ? Number(f.nominal).toLocaleString('id-ID') : '') + '"></div><div class="row wrapx"><button type="button" class="btn g sm" data-act="lunasi">Lunasi ' + rp(tot) + '</button><span class="cap" id="sisaSetelah"></span></div><div class="errtxt" id="e-nominal"></div></div><div class="field"><span class="lbl">Metode pembayaran</span><div class="seg" role="radiogroup">' + ['Tunai', 'Transfer', 'Lainnya'].map(function (m) { return '<label><input type="radio" name="metode" value="' + m + '" data-in="metode"' + (f.metode === m ? ' checked' : '') + '><span>' + m + '</span></label>'; }).join('') + '</div></div><div class="field" id="s-tf" hidden><label>Foto bukti transfer (opsional)</label><input type="file" accept="image/*" data-in="foto" data-k="fotoTf" class="input"><div id="pv-fotoTf"></div></div></div>' +
      '<div id="s-janji" hidden class="field"><label for="f-janji">Tanggal rencana bayar</label><input id="f-janji" type="date" class="input" min="' + todayS() + '" data-in="fld" data-k="tanggalJanji" value="' + esc(f.tanggalJanji) + '"><div class="errtxt" id="e-janji"></div></div>' +
      '<div id="s-talang" hidden class="stack"><div class="field"><label for="f-nomt">Nominal ditalangi</label><div class="money"><input id="f-nomt" class="input num" inputmode="numeric" data-in="nom" data-k="nominal" placeholder="0" autocomplete="off" value="' + (f.nominal ? Number(f.nominal).toLocaleString('id-ID') : '') + '"></div><div class="row wrapx"><button type="button" class="btn g sm" data-act="lunasi">Talangi semua ' + rp(tot) + '</button></div><div class="errtxt" id="e-nominalt"></div></div><div class="field"><span class="lbl">Sumber dana</span><div class="seg">' + ['Petugas', 'Kantor'].map(function (m) { return '<label><input type="radio" name="sumber" value="' + m + '" data-in="fld" data-k="sumber"' + (f.sumber === m ? ' checked' : '') + '><span>' + m + '</span></label>'; }).join('') + '</div></div><div class="field"><label for="f-jt">Jatuh tempo penggantian</label><input id="f-jt" type="date" class="input" min="' + todayS() + '" data-in="fld" data-k="jatuhTempo" value="' + esc(f.jatuhTempo) + '"><div class="errtxt" id="e-jt"></div></div></div>' +
      '<div class="field"><label for="f-cat">Catatan (opsional)</label><textarea id="f-cat" class="textarea" maxlength="300" data-in="fld" data-k="catatan" placeholder="Mis. pemilik sedang keluar kota">' + esc(f.catatan) + '</textarea></div>' +
      '<div class="field"><label>Foto kunjungan (opsional)</label><input type="file" accept="image/*" capture="environment" data-in="foto" data-k="foto" class="input"><div id="pv-foto"></div></div>' +
      '<button class="btn p block" data-act="review">Periksa &amp; Simpan</button></div></div>' +
      '<div class="card pad" style="margin-top:14px"><h2 class="h3" style="margin-bottom:8px">Riwayat Tagihan</h2><div class="stack" style="gap:6px">' + (tags.length ? tags.map(function (t) { return '<div class="row sp"><span>' + perLbl(t.periode) + '</span><span class="num">' + rp(t.nominal) + '</span>' + badge(t.status) + '</div>'; }).join('') : '<p class="cap">Belum ada tagihan.</p>') + '</div></div>' +
      '<div class="card pad" style="margin-top:14px"><h2 class="h3" style="margin-bottom:8px">Kunjungan Terakhir</h2>' + (kj.length ? kj.map(function (k) { return '<div class="row sp" style="padding:6px 0"><span class="cap">' + tglJam(k.waktu) + '</span>' + badge(k.hasil === 'Dibayar' ? 'Lunas' : k.hasil) + '</div>' + (k.catatan ? '<p class="cap">“' + esc(k.catatan) + '”</p>' : ''); }).join('') : '<p class="cap">Belum ada kunjungan tercatat.</p>') + '</div></div>';
  },
  after: function () { syncForm(); }
};
function syncForm() {
  const f = S.form; if (!f) return; const v = function (id, on) { const e = $(id); if (e) e.hidden = !on; };
  v('#s-bayar', f.hasil === 'Dibayar'); v('#s-janji', f.hasil === 'Janji Bayar'); v('#s-talang', f.hasil === 'Ditalangi'); v('#s-tf', f.hasil === 'Dibayar' && f.metode === 'Transfer');
  const tot = sisaP(f.idp), n = $('#sisaSetelah'); if (n) n.textContent = f.nominal ? 'Sisa setelah bayar: ' + rp(Math.max(0, tot - Number(f.nominal))) : '';
}
function validateForm() {
  const f = S.form, tot = sisaP(f.idp), er = {}; const nom = Number(f.nominal) || 0;
  if (!f.hasil) er['e-hasil'] = 'Pilih hasil kunjungan.';
  if (f.hasil === 'Dibayar') { if (!(nom > 0)) er['e-nominal'] = 'Nominal harus lebih dari 0.'; else if (nom > tot) er['e-nominal'] = 'Nominal melebihi sisa tagihan (' + rp(tot) + ').'; }
  if (f.hasil === 'Janji Bayar' && (!f.tanggalJanji || f.tanggalJanji < todayS())) er['e-janji'] = 'Tanggal rencana bayar wajib diisi (hari ini atau setelahnya).';
  if (f.hasil === 'Ditalangi') { if (!(nom > 0)) er['e-nominalt'] = 'Nominal harus lebih dari 0.'; else if (nom > tot) er['e-nominalt'] = 'Nominal melebihi sisa tagihan (' + rp(tot) + ').'; if (!f.jatuhTempo || f.jatuhTempo < todayS()) er['e-jt'] = 'Jatuh tempo wajib diisi.'; }
  $$('.errtxt').forEach(function (e) { if (e.id && e.id.indexOf('e-') === 0) e.textContent = ''; });
  Object.keys(er).forEach(function (k) { const e = $('#' + k); if (e) e.textContent = er[k]; });
  const first = Object.keys(er)[0]; if (first) { const e = $('#' + first); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  return !first;
}
function reviewForm() {
  if (!validateForm()) return;
  const f = S.form, p = S.ix.pel[f.idp], tot = sisaP(f.idp), nom = Number(f.nominal) || 0;
  let rows = [['Pelanggan', p.nama], ['ID', p.id_pelanggan], ['Hasil', f.hasil]];
  if (f.hasil === 'Dibayar') rows.push(['Nominal diterima', rp(nom)], ['Metode', f.metode], ['Sisa setelah bayar', rp(tot - nom) + (tot - nom === 0 ? ' (Lunas)' : '')]);
  if (f.hasil === 'Janji Bayar') rows.push(['Rencana bayar', tgl(f.tanggalJanji)]);
  if (f.hasil === 'Ditalangi') rows.push(['Nominal ditalangi', rp(nom)], ['Sumber dana', f.sumber], ['Jatuh tempo', tgl(f.jatuhTempo)]);
  if (f.catatan) rows.push(['Catatan', f.catatan]);
  openModal(mHead('Konfirmasi Transaksi') + '<p class="cap" style="margin-bottom:12px">Periksa kembali sebelum disimpan. Transaksi uang tidak dapat diubah, hanya dibatalkan Admin dengan alasan.</p><div class="receipt" style="padding:0;box-shadow:none;max-width:none;border:0"><dl>' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl></div><div class="row" style="margin-top:18px"><button class="btn o grow" data-act="closeModal">Periksa Lagi</button><button class="btn p grow" id="btn-save" data-act="submitForm">Simpan Transaksi</button></div>', { label: 'Konfirmasi Transaksi' });
}
function submitForm() {
  const f = S.form; if (!f) return; const b = $('#btn-save'); if (b) { b.disabled = true; }
  const p = { reqId: f.reqId, idPelanggan: f.idp, tugasId: f.tugasId || '', hasil: f.hasil, nominal: Number(f.nominal) || 0, metode: f.metode, catatan: f.catatan.trim(), tanggalJanji: f.tanggalJanji, sumber: f.sumber, jatuhTempo: f.jatuhTempo, tanggal: todayS() };
  if (f.hasil !== 'Dibayar' && f.hasil !== 'Ditalangi') p.nominal = 0;
  const undo = optApply('kunjungan', p); enqueue('kunjungan', p, undo);
  if (f.foto) enqueue('foto', { reqId: f.reqId, kind: 'foto', dataUrl: f.foto });
  if (f.fotoTf && f.hasil === 'Dibayar' && f.metode === 'Transfer') enqueue('foto', { reqId: f.reqId, kind: 'transfer', dataUrl: f.fotoTf });
  S.form = null; closeModal(true);
  if (p.hasil === 'Dibayar') { S.stack = [{ view: 'tugas', params: {}, y: 0 }]; S.view = 'bukti'; S.params = { req: p.reqId }; render(); window.scrollTo(0, 0); toast('Pembayaran dicatat', 'ok'); }
  else { toast('Kunjungan dicatat', 'ok'); back(); }
}
function compressImage(file) {
  return new Promise(function (res, rej) {
    const fr = new FileReader();
    fr.onerror = function () { rej(); };
    fr.onload = function () {
      const img = new Image();
      img.onerror = function () { rej(); };
      img.onload = function () { const m = 1280, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.7)); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ================================ BUKTI =================================== */
const findInv = function () { const p = S.params; return S.t.Invoice.filter(function (i) { return (p.req && i.req_id === p.req) || (p.no && i.no_invoice === p.no); })[0]; };
V.bukti = {
  render: function () {
    const inv = findInv(); if (!inv) return '<div class="wrap">' + emptyBox('file', 'Bukti tidak ditemukan', 'Data mungkin belum tersinkron.', '<button class="btn p" data-act="back">Kembali</button>') + '</div>';
    const s = invSnap(inv), pel = S.ix.pel[inv.id_pelanggan] || {}, tmp = !!inv._tmp, batal = inv.status === 'Batal', pdfA = S.pdf[inv.no_invoice + 'A4'], pdf58 = S.pdf[inv.no_invoice + '58'];
    const dl = function (l, v) { return '<dt>' + l + '</dt><dd>' + v + '</dd>'; };
    const title = batal ? 'Transaksi Dibatalkan' : (inv.jenis_transaksi === 'Pembayaran' ? 'Pembayaran Berhasil' : 'Cicilan Talangan Diterima');
    const btnPdf = function (fmt, label, obj) { return obj ? '<a class="btn o grow" target="_blank" rel="noopener" href="' + esc(obj.download) + '">' + ic('download', 'sm') + label + '</a>' : '<button class="btn o grow" data-act="pdf" data-fmt="' + fmt + '"' + (tmp || batal ? ' disabled' : '') + '>' + ic('download', 'sm') + label + '</button>'; };
    const wa = pdfA ? '<a class="btn p grow" target="_blank" rel="noopener" href="' + waLink(pel.no_hp || '', 'Halo ' + (s.nama || '') + ', terima kasih. Bukti ' + (inv.jenis_transaksi === 'Pembayaran' ? 'pembayaran' : 'cicilan talangan') + ' ' + inv.no_invoice + ' sebesar ' + rp(inv.nominal) + ' (' + (s.periode || '') + '): ' + pdfA.url) + '">' + ic('chat', 'sm') + 'Kirim via WhatsApp</a>' : '<button class="btn p grow" data-act="pdf" data-fmt="A4" data-then="wa"' + (tmp || batal ? ' disabled' : '') + '>' + ic('chat', 'sm') + 'Siapkan WhatsApp</button>';
    return '<div class="wrap">' + pageHead('Bukti Pembayaran', null, null, true) + '<div class="card receipt"><div class="ok" style="' + (batal ? 'background:var(--b-tunggak-bg);color:var(--err)' : '') + '">' + ic(batal ? 'x' : 'check', 'xl') + '</div><h2 class="h2 center">' + title + '</h2><p class="cap center">' + (tmp ? '<span class="pending">' + ic('cloud', 'sm') + 'Menerbitkan nomor bukti…</span>' : '<b class="num">' + esc(inv.no_invoice) + '</b>') + '</p>' +
      '<div class="tot center"><div class="cap">Nominal diterima</div><div class="v num">' + rp(inv.nominal) + '</div></div><dl>' + dl('Waktu', esc(tglJam(inv.waktu))) + dl('Pelanggan', esc(s.nama || '-')) + dl('ID Pelanggan', esc(s.id_pelanggan || '-')) + dl('Alamat / RBM', esc((s.alamat || '-') + ' • ' + (s.rbm || '-'))) + dl('Jenis', esc(s.jenis || inv.jenis_transaksi)) + dl('Periode', esc(s.periode || '-')) + dl('Metode', esc(s.metode || '-')) + dl('Sisa', rp(s.sisa)) + dl('Status', badge(batal ? 'Batal' : (s.status === 'Lunas' || s.status === 'Talangan Lunas' ? 'Lunas' : 'Cicil'))) + dl('Petugas', esc(s.petugas || '-')) + '</dl><p class="cap center" style="margin-top:14px">' + esc(S.cfg.DISCLAIMER_BUKTI || '') + '</p></div>' +
      '<div class="row wrapx" style="max-width:460px;margin:14px auto 0">' + btnPdf('A4', 'Unduh PDF A4', pdfA) + btnPdf('58', 'Cetak 58 mm', pdf58) + '</div><div class="row wrapx" style="max-width:460px;margin:10px auto 0">' + wa + (pdfA ? '<button class="btn g" data-act="pdfPreview" data-fmt="A4">' + ic('eye', 'sm') + 'Pratinjau</button>' : '') + '</div>' +
      (S.cfg.WA_SIAP === '1' && !batal ? '<div class="row" style="max-width:460px;margin:10px auto 0"><button class="btn g grow" data-act="kirimBukti" data-no="' + esc(inv.no_invoice) + '"' + (tmp ? ' disabled' : '') + '>' + ic('cloud', 'sm') + 'Kirim otomatis lewat sistem WA</button></div>' : '') +
      '<div class="row" style="max-width:460px;margin:10px auto 0"><button class="btn o grow" data-act="nav" data-v="' + (isAdmin() ? 'laporan' : 'tugas') + '">' + (isAdmin() ? 'Selesai' : 'Kembali ke Tugas') + '</button>' + (batal || tmp ? '' : '<button class="btn g" data-act="batalDlg" data-no="' + esc(inv.no_invoice) + '">' + (isAdmin() ? 'Batalkan' : 'Ajukan Pembatalan') + '</button>') + '</div></div>';
  }
};
async function getPdf(no, fmt) {
  const key = no + fmt; if (S.pdf[key]) return S.pdf[key];
  const r = await call('bukti', { noInvoice: no, fmt: fmt }, { timeout: 60000 }); S.pdf[key] = r; return r;
}
function prefetchPdf(rq) { const inv = S.t.Invoice.filter(function (i) { return i.req_id === rq && !i._tmp; })[0]; if (inv && S.view === 'bukti') getPdf(inv.no_invoice, 'A4').then(function () { if (S.view === 'bukti') render(true); }).catch(function () {}); }

/* ================================ TALANGAN ================================ */
V.talangan = {
  render: function () {
    const f = uiF('talangan', { tab: 'Belum Lunas', sumber: 'Semua' }), today = todayS(), adm = isAdmin();
    const all = S.t.Talangan.filter(function (t) { return t.status !== 'Batal' && (!adm || !f.bm || t.billman_id === f.bm); });
    const akt = all.filter(talAktif), lewat = akt.filter(function (t) { return t.jatuh_tempo < today; }), soon = akt.filter(function (t) { return t.jatuh_tempo >= today && t.jatuh_tempo <= addD(today, 7); });
    const rows = all.filter(function (t) { return (f.tab === 'Semua' || (f.tab === 'Belum Lunas' ? talAktif(t) : t.status === 'Lunas')) && (f.sumber === 'Semua' || t.sumber_dana === f.sumber); }).sort(function (a, b) { return a.jatuh_tempo < b.jatuh_tempo ? -1 : 1; });
    const kpi = function (l, v, s) { return '<div class="card kpi"><span class="l">' + l + '</span><span class="v num">' + v + '</span><span class="cap">' + s + '</span></div>'; };
    return '<div class="wrap">' + pageHead('Talangan', 'Dana yang dikeluarkan lebih dulu untuk pelanggan', '<button class="btn p" data-act="newTalangan">' + ic('plus', 'sm') + 'Catat Talangan Baru</button>') +
      '<div class="grid g4 keep">' + kpi('Total talangan aktif', rp(sum(akt, function (t) { return t.sisa; })), akt.length + ' talangan') + kpi('Petugas (sisa)', rp(sum(akt.filter(function (t) { return t.sumber_dana === 'Petugas'; }), function (t) { return t.sisa; })), 'Dana pribadi petugas') + kpi('Kantor (sisa)', rp(sum(akt.filter(function (t) { return t.sumber_dana === 'Kantor'; }), function (t) { return t.sisa; })), 'Dana kantor') + kpi('Jatuh tempo', lewat.length + ' lewat', soon.length + ' dalam 7 hari') + '</div>' +
      '<div class="row wrapx" style="margin-top:14px">' + chipRow('talTab', ['Belum Lunas', 'Lunas', 'Semua'], f.tab) + chipRow('talSumber', ['Semua', 'Petugas', 'Kantor'], f.sumber) + (adm ? '<select class="select" style="width:auto" data-in="talBm" aria-label="Filter Billman"><option value="">Semua Billman</option>' + S.t.Users.filter(function (u) { return u.peran === 'Billman'; }).map(function (u) { return '<option value="' + u.user_id + '"' + (f.bm === u.user_id ? ' selected' : '') + '>' + esc(u.nama) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      (rows.length ? '<div class="grid auto" style="margin-top:6px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + rows.map(function (t) { const tg = S.ix.tagId[t.tagihan_id], p = tg ? S.ix.pel[tg.id_pelanggan] : null, late = talAktif(t) && t.jatuh_tempo < today; return '<div class="card pad stack" style="gap:8px"><div class="row sp"><div><div class="h4">' + esc(p ? p.nama : 'Pelanggan') + '</div><div class="cap">' + esc(p ? p.id_pelanggan : '') + ' • ' + (tg ? perLbl(tg.periode) : '') + '</div></div>' + badge(t.status) + '</div><div class="row sp"><div><div class="cap">Sisa talangan</div><div class="amt num">' + rp(t.sisa) + '</div></div><div class="right"><div class="cap">dari ' + rp(t.nominal) + '</div><span class="badge ' + (t.sumber_dana === 'Kantor' ? 's-janji' : 's-ditalangi') + '">' + esc(t.sumber_dana) + '</span></div></div><div class="cap" style="' + (late ? 'color:var(--err);font-weight:700' : '') + '">' + ic('calendar', 'sm') + ' Jatuh tempo ' + tgl(t.jatuh_tempo) + (late ? ' — TERLAMBAT' : '') + '</div>' + (adm ? '<div class="cap">Billman: ' + esc(userName(t.billman_id)) + '</div>' : '') + '<div class="row wrapx">' + (talAktif(t) ? '<button class="btn p sm grow" data-act="cicilDlg" data-id="' + t.talangan_id + '">Catat Cicilan</button>' : '') + (t.status !== 'Lunas' && !String(t.talangan_id).startsWith('TMP') ? '<button class="btn g sm" data-act="batalTalDlg" data-id="' + t.talangan_id + '">' + (adm ? 'Batalkan' : 'Ajukan Batal') + '</button>' : '') + '</div></div>'; }).join('') + '</div>' : emptyBox('wallet', 'Belum ada talangan', 'Talangan dicatat saat kunjungan atau dari tombol di atas.'));
  }
};
function pickPelanggan(title, cb, filterFn) {
  S._pick = cb;
  const list = function (q) { const rows = S.t.Pelanggan.filter(function (p) { return matchQ(p, q) && (!filterFn || filterFn(p)); }).sort(function (a, b) { return sisaP(b.id_pelanggan) - sisaP(a.id_pelanggan); }).slice(0, 30); return rows.length ? rows.map(function (p) { return '<button type="button" class="li" data-act="pickDo" data-id="' + esc(p.id_pelanggan) + '"><span class="grow"><span class="t" style="display:block">' + esc(p.nama) + '</span><span class="d" style="display:block">' + esc(p.id_pelanggan) + ' • ' + esc(p.alamat) + '</span></span><b class="num">' + rp(sisaP(p.id_pelanggan)) + '</b></button>'; }).join('') : '<p class="cap center" style="padding:14px">Tidak ada pelanggan yang cocok.</p>'; };
  S._pickList = list;
  openModal(mHead(title) + '<div class="field" style="margin-bottom:10px"><input class="input" type="search" data-in="pickQ" placeholder="Cari nama / ID / alamat" aria-label="Cari pelanggan"></div><div id="pickL" class="stack">' + list('') + '</div>', { label: title });
}
function talanganDlg(idp) {
  const p = S.ix.pel[idp], tot = sisaP(idp);
  S.tf = { reqId: newReq(), idp: idp, nominal: tot, sumber: 'Petugas', jatuhTempo: addD(todayS(), 14), catatan: '' };
  if (!tot) { toast('Pelanggan ini tidak punya tagihan terbuka.', 'err'); return; }
  openModal(mHead('Catat Talangan Baru') + '<p class="cap" style="margin-bottom:10px">' + esc(p.nama) + ' • sisa tagihan ' + rp(tot) + '</p><div class="stack"><div class="field"><label for="t-nom">Nominal ditalangi</label><div class="money"><input id="t-nom" class="input num" inputmode="numeric" data-in="tfNom" value="' + tot.toLocaleString('id-ID') + '"></div></div><div class="field"><span class="lbl">Sumber dana</span><div class="seg">' + ['Petugas', 'Kantor'].map(function (m) { return '<label><input type="radio" name="tsum" value="' + m + '" data-in="tfFld" data-k="sumber"' + (m === 'Petugas' ? ' checked' : '') + '><span>' + m + '</span></label>'; }).join('') + '</div></div><div class="field"><label for="t-jt">Jatuh tempo penggantian</label><input id="t-jt" type="date" class="input" min="' + todayS() + '" data-in="tfFld" data-k="jatuhTempo" value="' + S.tf.jatuhTempo + '"></div><div class="field"><label for="t-cat">Catatan</label><textarea id="t-cat" class="textarea" maxlength="300" data-in="tfFld" data-k="catatan"></textarea></div><div class="errtxt" id="e-tf"></div><button class="btn p block" data-act="tfSave">Simpan Talangan</button></div>', { label: 'Talangan baru' });
}
function cicilDlg(id) {
  const t = S.ix.tal[id], tg = S.ix.tagId[t.tagihan_id], p = tg && S.ix.pel[tg.id_pelanggan];
  S.cc = { reqId: newReq(), id: id, nominal: t.sisa, metode: 'Tunai' };
  openModal(mHead('Catat Cicilan Talangan') + '<p class="cap" style="margin-bottom:10px">' + esc(p ? p.nama : '') + ' • sisa talangan <b>' + rp(t.sisa) + '</b></p><div class="stack"><div class="field"><label for="c-nom">Nominal dibayar pelanggan</label><div class="money"><input id="c-nom" class="input num" inputmode="numeric" data-in="ccNom" value="' + t.sisa.toLocaleString('id-ID') + '"></div><div class="row wrapx"><button type="button" class="btn g sm" data-act="ccLunas">Lunasi ' + rp(t.sisa) + '</button></div></div><div class="field"><span class="lbl">Metode</span><div class="seg">' + ['Tunai', 'Transfer', 'Lainnya'].map(function (m) { return '<label><input type="radio" name="cm" value="' + m + '" data-in="ccMet"' + (m === 'Tunai' ? ' checked' : '') + '><span>' + m + '</span></label>'; }).join('') + '</div></div><div class="errtxt" id="e-cc"></div><button class="btn p block" data-act="ccSave">Simpan Cicilan</button></div>', { label: 'Cicilan talangan' });
}
function reasonDlg(title, hint, okLabel, fn) {
  S._reason = fn;
  openModal(mHead(title) + '<p class="cap" style="margin-bottom:10px">' + hint + '</p><div class="field"><label for="r-al">Alasan (wajib)</label><textarea id="r-al" class="textarea" maxlength="300" placeholder="Mis. salah input nominal"></textarea></div><div class="errtxt" id="e-r" style="margin:6px 0"></div><div class="row" style="justify-content:flex-end"><button class="btn o" data-act="closeModal">Batal</button><button class="btn p" id="r-ok" data-act="reasonGo">' + okLabel + '</button></div>', { label: title });
}

/* ================================ RIWAYAT ================================= */
function rangeOf(k) {
  const t = todayS(), a = t.split('-').map(Number);
  if (k === 'Hari ini') return [t, t]; if (k === '7 hari') return [addD(t, -6), t]; if (k === 'Bulan ini') return [t.slice(0, 7) + '-01', t];
  if (k === 'Bulan lalu') { let y = a[0], m = a[1] - 1; if (m < 1) { m = 12; y--; } return [y + '-' + p2(m) + '-01', addD(t.slice(0, 7) + '-01', -1)]; }
  return null;
}
function riwayatData() {
  const f = uiF('riwayat', { pre: 'Bulan ini', jenis: 'Semua', tab: 'Transaksi', batal: false }), r = f.pre === 'Kustom' ? [f.from || todayS(), f.to || todayS()] : rangeOf(f.pre), adm = isAdmin();
  const inv = S.t.Invoice.filter(function (i) { const d = i.waktu.slice(0, 10); return d >= r[0] && d <= r[1] && (f.batal || i.status === 'Terbit') && (f.jenis === 'Semua' || i.jenis_transaksi === f.jenis) && (!adm || !f.bm || i.billman_id === f.bm) && (!f.q || (invSnap(i).nama + ' ' + i.no_invoice + ' ' + i.id_pelanggan).toLowerCase().indexOf(f.q.toLowerCase()) > -1); }).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
  return { f: f, r: r, inv: inv, ok: inv.filter(function (i) { return i.status === 'Terbit'; }) };
}
V.riwayat = {
  render: function () {
    const d = riwayatData(), f = d.f, adm = isAdmin();
    const tot = sum(d.ok, function (i) { return i.nominal; }), met = function (m) { return sum(d.ok.filter(function (i) { return invSnap(i).metode === m; }), function (i) { return i.nominal; }); };
    const kj = S.t.Kunjungan.filter(function (k) { const x = k.waktu.slice(0, 10); return x >= d.r[0] && x <= d.r[1]; });
    const kpi = function (l, v, s) { return '<div class="card kpi"><span class="l">' + l + '</span><span class="v num">' + v + '</span><span class="cap">' + s + '</span></div>'; };
    const older = d.r[0] < (S.winStart || '0');
    return '<div class="wrap">' + pageHead(adm ? 'Riwayat Transaksi' : 'Riwayat & Rekap Pribadi', tgl(d.r[0]) + ' – ' + tgl(d.r[1]), '<button class="btn o sm" data-act="expRiwayat" data-f="csv">' + ic('download', 'sm') + 'CSV</button><button class="btn o sm" data-act="expRiwayat" data-f="xlsx">' + ic('download', 'sm') + 'Excel</button>') +
      '<div class="chips">' + ['Hari ini', '7 hari', 'Bulan ini', 'Bulan lalu', 'Kustom'].map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (f.pre === k) + '" data-act="chip" data-k="rwPre" data-v="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
      (f.pre === 'Kustom' ? '<div class="row wrapx" style="margin-bottom:8px"><input type="date" class="input" style="width:auto" data-in="rwFld" data-k="from" value="' + esc(f.from || todayS()) + '" aria-label="Dari tanggal"><span>s.d.</span><input type="date" class="input" style="width:auto" data-in="rwFld" data-k="to" value="' + esc(f.to || todayS()) + '" aria-label="Sampai tanggal"></div>' : '') +
      '<div class="grid g4 keep" style="margin:8px 0 14px">' + kpi('Total tertagih', rp(tot), d.ok.length + ' transaksi') + kpi('Tunai', rp(met('Tunai')), 'Diterima tunai') + kpi('Transfer', rp(met('Transfer')), 'Via transfer') + kpi('Kunjungan', kj.length, kj.filter(function (k) { return k.hasil === 'Dibayar'; }).length + ' bayar') + '</div>' +
      '<div class="row wrapx" style="margin-bottom:6px">' + searchField('riwayat', 'Cari nama / no. bukti…', f.q || '') + '<select class="select" style="width:auto" data-in="rwJenis" aria-label="Jenis">' + ['Semua', 'Pembayaran', 'Cicilan Talangan'].map(function (j) { return '<option' + (f.jenis === j ? ' selected' : '') + '>' + j + '</option>'; }).join('') + '</select>' + (adm ? '<select class="select" style="width:auto" data-in="rwBm" aria-label="Billman"><option value="">Semua Billman</option>' + S.t.Users.filter(function (u) { return u.peran === 'Billman'; }).map(function (u) { return '<option value="' + u.user_id + '"' + (f.bm === u.user_id ? ' selected' : '') + '>' + esc(u.nama) + '</option>'; }).join('') + '</select>' : '') + '<label class="chip"><input type="checkbox" data-in="rwBatal"' + (f.batal ? ' checked' : '') + '> Tampilkan batal</label></div>' +
      (older && !S.ui.olderLoaded ? '<div class="card pad-sm row sp wrapx" style="margin-bottom:10px"><span class="cap">Rentang ini mencakup data lebih lama dari yang dimuat otomatis.</span><button class="btn g sm" data-act="loadOlder">Muat riwayat lama</button></div>' : '') +
      '<div id="lst">' + riwayatTable(d) + '</div></div>';
  }
};
function riwayatTable(d) {
  if (!d.inv.length) return emptyBox('history', 'Belum ada transaksi', 'Tidak ada transaksi pada rentang dan filter ini.');
  const f = d.f, lim = f.limit || 50;
  return '<div class="card tblw"><table class="tbl"><thead><tr><th>Waktu</th><th>No. Bukti</th><th>Pelanggan</th><th>Jenis</th><th>Metode</th><th class="r">Nominal</th><th>Status</th></tr></thead><tbody>' + d.inv.slice(0, lim).map(function (i) { const s = invSnap(i); return '<tr class="clk" tabindex="0" data-act="openBukti" data-no="' + esc(i.no_invoice) + '"><td>' + tglJam(i.waktu).replace(' WIB', '') + '</td><td class="num">' + (i._tmp ? '<span class="pending">menunggu</span>' : esc(i.no_invoice)) + '</td><td><b>' + esc(s.nama || '-') + '</b></td><td>' + esc(i.jenis_transaksi) + '</td><td>' + esc(s.metode || '-') + '</td><td class="r num"><b>' + rp(i.nominal) + '</b></td><td>' + badge(i.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' + moreBtn('riwayat', Math.min(lim, d.inv.length), d.inv.length);
}

/* ================================== AKUN ================================== */
V.akun = {
  live: false, always: true,
  render: function () {
    const u = S.me, last = S.lastSync ? jam(ymd(S.lastSync) + ' ' + p2(wibD(S.lastSync).getUTCHours()) + ':' + p2(wibD(S.lastSync).getUTCMinutes())) : '-', dark = document.documentElement.dataset.theme === 'dark';
    return '<div class="wrap" style="max-width:720px">' + pageHead('Akun', null, null, true) +
      '<div class="card pad row"><span class="round" style="width:56px;height:56px">' + ic('user', 'lg') + '</span><div class="grow"><div class="h3">' + esc(u.nama) + '</div><div class="cap">' + esc(u.no_hp) + ' • ' + esc(u.peran) + '</div></div></div>' +
      (S.pinBawaan ? '<div class="card pad-sm" style="margin-top:12px;border-left:5px solid var(--warn)"><b>PIN Anda masih PIN bawaan.</b><div class="cap">Ganti sekarang agar akun aman.</div></div>' : '') +
      '<div class="card pad stack" style="margin-top:14px"><h2 class="h3">Ganti PIN</h2><div class="field"><label for="p-lama">PIN lama</label><input id="p-lama" class="input" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div><div class="field"><label for="p-baru">PIN baru (6 digit)</label><input id="p-baru" class="input" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div><div class="errtxt" id="e-pin"></div><button class="btn p" data-act="savePin">Simpan PIN Baru</button></div>' +
      '<div class="card pad stack" style="margin-top:14px"><h2 class="h3">Tampilan &amp; sinkronisasi</h2><div class="row sp"><span>Mode gelap</span><button class="btn o sm" data-act="theme" aria-pressed="' + dark + '">' + ic(dark ? 'sun' : 'moon', 'sm') + (dark ? 'Matikan' : 'Aktifkan') + '</button></div><div class="row sp"><span>Sinkron terakhir</span><span class="cap">' + last + ' WIB</span></div><div class="row sp"><span>Antrean belum terkirim</span><b>' + S.outbox.length + '</b></div><button class="btn o" data-act="syncNow">' + ic('refresh', 'sm') + 'Sinkronkan sekarang</button>' +
      (S.failed.length ? '<div class="divider"></div><b style="color:var(--err)">Transaksi gagal tersimpan (' + S.failed.length + ')</b>' + S.failed.slice(-5).map(function (x) { const pe = S.ix.pel[x.payload.idPelanggan]; return '<div class="cap">• ' + esc(pe ? pe.nama : x.payload.idPelanggan || '') + ': ' + esc(x.message) + '</div>'; }).join('') + '<button class="btn g sm" data-act="clearFailed">Tandai sudah dibaca</button>' : '') + '</div>' +
      '<div class="card pad stack" style="margin-top:14px"><h2 class="h3">Aplikasi &amp; keamanan</h2><div class="row sp wrapx"><span>Pasang di layar utama</span><button class="btn o sm" data-act="installPwa" id="btn-install">' + ic('download', 'sm') + 'Pasang aplikasi</button></div><div class="row sp wrapx"><span>Keluar di semua perangkat</span><button class="btn g sm" data-act="keluarSemua">Keluar semua</button></div><p class="cap">Versi 2.0 • respons server terakhir: ' + (S.ms ? S.ms + ' ms' : '-') + '</p></div>' +
      '<button class="btn d block" style="margin-top:14px" data-act="logout">' + ic('logout', 'sm') + 'Keluar</button></div>';
  }
};
