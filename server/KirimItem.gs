/** KirimItem.gs : perantara antara aplikasi Stock Opname dan GitHub.
 *
 *  Aplikasi mengirim daftar item satu unit ke sini, lalu skrip ini menggantikan
 *  berkas master/<UNIT>.json di repo SO. Kunci GitHub hanya ada di sini (Script Properties),
 *  tidak pernah ada di browser, di HP petugas, maupun di repo.
 *
 *  Yang bisa dilakukan pemegang kode kirim hanya satu: mengganti daftar item sebuah unit
 *  dengan daftar item yang sah. Berkas lain di repo tidak bisa disentuh, dan qty sistem
 *  serta harga ditolak.
 *
 *  Pemasangan (sekali saja), langkah lengkap ada di README:
 *   1. Script Properties: GITHUB_TOKEN = kunci GitHub (hanya repo SO, izin Contents: Read and write).
 *   2. Jalankan fungsi siapkan(). Kode kirim muncul di Execution log.
 *   3. Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 *   4. Isi alamat web app dan kode kirim di aplikasi, layar Kirim Daftar Item ke HP.
 *
 *  Jangan menulis kunci GitHub di berkas ini.
 */
var REPO = 'plataranbr/SO';
var CABANG = 'main';
var GRUP_MAKS = 3;                 /* 0 Food, 1 Beverage, 2 Material, 3 FG */
var BARIS_MAKS = 40000;

/** Jalankan dari editor: memeriksa kunci GitHub dan membuat kode kirim. */
function siapkan() {
  var p = PropertiesService.getScriptProperties();
  var r = github_('get', '/contents/master?ref=' + CABANG);
  if (r.kode !== 200) throw new Error(pesanGithub_(r.kode));
  /* Uji izin tulis tanpa mengubah isi repo: objek lepas ini tidak masuk ke cabang mana pun. */
  r = github_('post', '/git/blobs', { content: 'uji izin tulis', encoding: 'utf-8' });
  if (r.kode !== 201) throw new Error(pesanGithub_(r.kode));
  if (!p.getProperty('KODE_KIRIM')) gantiKode();
  Logger.log('Kunci GitHub berfungsi' + (r.habis ? ', berlaku sampai ' + r.habis : '') + '.');
  Logger.log('KODE KIRIM: ' + p.getProperty('KODE_KIRIM'));
}
/** Jalankan bila kode kirim bocor atau laptop berganti tangan. Kode lama langsung mati. */
function gantiKode() {
  var k = Utilities.getUuid().replace(/-/g, '').substring(0, 20);
  PropertiesService.getScriptProperties().setProperty('KODE_KIRIM', k);
  Logger.log('KODE KIRIM: ' + k);
}

function doGet() { return jawab_({ ok: true, pesan: 'Layanan kirim daftar item aktif.' }); }

function doPost(e) {
  try { return jawab_(kerjakan_(JSON.parse(e.postData.contents))); }
  catch (x) { return jawab_({ ok: false, pesan: 'Layanan gagal memproses: ' + (x && x.message || x) }); }
}
function jawab_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function kerjakan_(q) {
  var kode = PropertiesService.getScriptProperties().getProperty('KODE_KIRIM');
  if (!kode) return gagal_('Layanan belum disiapkan. Jalankan fungsi siapkan di Apps Script.');
  if (!q || String(q.kode || '') !== kode) return { ok: false, salahKode: true, pesan: 'Kode kirim salah.' };
  if (q.aksi === 'cek') {
    var c = github_('get', '/contents/master?ref=' + CABANG);
    return c.kode === 200 ? { ok: true, habis: c.habis } : gagal_(pesanGithub_(c.kode));
  }
  if (q.aksi !== 'kirim') return gagal_('Permintaan tidak dikenali.');

  var baru = periksaIsi_(q.isi, q.unit);
  if (typeof baru === 'string') return gagal_(baru);

  var kunci = LockService.getScriptLock();
  if (!kunci.tryLock(30000)) return gagal_('Ada kiriman lain yang sedang berjalan. Coba lagi sebentar.');
  try { return simpan_(baru, q); } finally { kunci.releaseLock(); }
}

/** Mengembalikan isi yang disusun ulang (hanya kolom yang dikenal), atau teks alasan penolakan. */
function periksaIsi_(o, unit) {
  if (!/^[A-Z]{2,10}$/.test(String(unit || ''))) return 'Kode unit tidak sah.';
  if (!o || o.v !== 2 || !Array.isArray(o.d) || !Array.isArray(o.st) || !Array.isArray(o.sc)) return 'Isi bukan daftar item.';
  if (o.unit !== unit) return 'Unit pada isi (' + o.unit + ') berbeda dengan unit tujuan (' + unit + ').';
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(String(o.p || ''))) return 'Periode tidak sah.';
  if (o.p > Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM')) return 'Periode ' + o.p + ' belum berjalan.';
  if (!o.d.length || o.d.length > BARIS_MAKS) return 'Jumlah item tidak wajar (' + o.d.length + ').';
  if (!o.st.length || o.st.length > 200 || o.sc.length > 1000) return 'Daftar store atau section tidak wajar.';
  var i, r;
  for (i = 0; i < o.st.length; i++) if (!teks_(o.st[i], 1, 80)) return 'Nama store tidak sah.';
  for (i = 0; i < o.sc.length; i++) if (!teks_(o.sc[i], 1, 80)) return 'Nama section tidak sah.';
  var d = [];
  for (i = 0; i < o.d.length; i++) {
    r = o.d[i];
    if (!Array.isArray(r) || r.length !== 7) return 'Baris ' + (i + 1) + ' tidak sesuai format.';
    if (!/^\d{6,8}$/.test(String(r[0])) || !teks_(r[1], 0, 200) || !teks_(r[2], 0, 40)) return 'Baris ' + (i + 1) + ' tidak sah.';
    if (r[3] !== 0 && r[3] !== 1) return 'Baris ' + (i + 1) + ' memuat angka stok. Qty sistem tidak boleh dikirim.';
    if (!indeks_(r[4], 0, o.st.length - 1) || !indeks_(r[5], 0, o.sc.length - 1) || !indeks_(r[6], -1, GRUP_MAKS)) return 'Baris ' + (i + 1) + ' menunjuk store atau kategori yang tidak ada.';
    d.push([String(r[0]), r[1], r[2], r[3], r[4], r[5], r[6]]);
  }
  return { v: 2, unit: unit, p: o.p, noPrice: true, noQty: true, st: o.st.slice(), sc: o.sc.slice(), d: d };
}
function teks_(s, min, maks) { return typeof s === 'string' && s.length >= min && s.length <= maks && !/[<\u0000-\u001f\u007f-\u009f]/.test(s); }
function indeks_(n, min, maks) { return typeof n === 'number' && n % 1 === 0 && n >= min && n <= maks; }

function simpan_(baru, q) {
  var jalur = '/contents/master/' + baru.unit + '.json', teks = JSON.stringify(baru);
  var r = github_('get', jalur + '?ref=' + CABANG), lama = null, sha = '', teksLama = '';
  if (r.kode === 200) {
    sha = r.isi.sha;
    var b64 = r.isi.content;
    if (!b64) {                    /* berkas di atas 1 MB tidak disertakan oleh jalur ini */
      var b = github_('get', '/git/blobs/' + sha);
      if (b.kode !== 200) return gagal_(pesanGithub_(b.kode));
      b64 = b.isi.content;
    }
    teksLama = Utilities.newBlob(Utilities.base64Decode(b64.replace(/\s/g, ''))).getDataAsString('UTF-8').trim();
    try { lama = JSON.parse(teksLama); } catch (x) { lama = null; }
  } else if (r.kode !== 404) return gagal_(pesanGithub_(r.kode));

  var hasil = { ok: true, unit: baru.unit, p: baru.p, n: baru.d.length, habis: r.habis };
  if (teks === teksLama) { hasil.sama = true; return hasil; }

  /* Persetujuan hanya berlaku untuk isi server yang dilihat saat disetujui. */
  var perlu = perbandingan_(baru, lama, sha);
  if (perlu.alasan.length && !(q.paksa === true && String(q.sha || '') === sha)) {
    perlu.ok = false; perlu.perluSetuju = true; perlu.sha = sha;
    return perlu;
  }
  var kirim = { message: 'Daftar item ' + baru.unit + ' ' + baru.p + ' (' + baru.d.length + ' item)',
                content: Utilities.base64Encode(teks, Utilities.Charset.UTF_8), branch: CABANG };
  if (sha) kirim.sha = sha;
  r = github_('put', jalur, kirim);
  if (r.kode === 200 || r.kode === 201) return hasil;
  if (r.kode === 409 || r.kode === 422) return gagal_('Berkas di server berubah saat dikirim. Tekan kirim sekali lagi.');
  return gagal_(pesanGithub_(r.kode));
}

/** Hal yang perlu ditanyakan dulu kepada pengirim. */
function perbandingan_(baru, lama, sha) {
  var h = { alasan: [], n: baru.d.length };
  if (!sha) { h.alasan.push('baru'); return h; }
  var isi = lama && (lama.d || lama.i);
  if (!Array.isArray(isi) || !isi.length) { h.alasan.push('rusak'); return h; }
  h.pLama = String(lama.p || ''); h.nLama = isi.length;
  if (h.pLama > baru.p) h.alasan.push('mundur');
  else if (h.pLama === baru.p) h.alasan.push('ganti');
  if (h.n < 0.7 * h.nLama) h.alasan.push('sedikit');
  /* Nomor artikel banyak yang sama antar unit, jadi yang dicocokkan nomor beserta namanya. */
  var ada = {}, cocok = 0;
  baru.d.forEach(function (r) { ada[r[0] + '|' + r[1].trim()] = 1; });
  isi.forEach(function (r) { if (ada[r[0] + '|' + String(r[1]).trim()]) cocok++; });
  h.cocok = Math.round(100 * cocok / isi.length);
  if (h.cocok < 60) h.alasan.push('beda');
  return h;
}

function gagal_(pesan) { return { ok: false, pesan: pesan }; }

function github_(metode, jalur, isi) {
  var kunci = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!kunci) return { kode: 0 };
  var opsi = { method: metode, muteHttpExceptions: true, headers: {
    Authorization: 'Bearer ' + kunci.trim(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } };
  if (isi) { opsi.contentType = 'application/json'; opsi.payload = JSON.stringify(isi); }
  var r;
  try { r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + jalur, opsi); }
  catch (x) { return { kode: -1 }; }        /* pesan aslinya tidak diteruskan ke browser */
  var h = r.getHeaders(), habis = '';
  Object.keys(h).forEach(function (k) { if (k.toLowerCase() === 'github-authentication-token-expiration') habis = String(h[k]).substring(0, 10); });
  var o = null; try { o = JSON.parse(r.getContentText()); } catch (x) {}
  return { kode: r.getResponseCode(), isi: o, habis: habis };
}
function pesanGithub_(kode) {
  if (kode === 0) return 'Kunci GitHub belum diisi di Script Properties (GITHUB_TOKEN).';
  if (kode === 401) return 'Kunci GitHub salah atau sudah kedaluwarsa. Buat kunci baru, lalu ganti isi GITHUB_TOKEN di Script Properties.';
  if (kode === 403 || kode === 404) return 'Kunci GitHub tidak boleh menulis ke repo SO. Periksa: repo SO dipilih, dan izin Contents bernilai Read and write.';
  if (kode === 429) return 'GitHub sedang membatasi permintaan. Coba lagi beberapa menit lagi.';
  return 'GitHub tidak menjawab dengan benar (' + kode + '). Kirim sekali lagi, aman diulang.';
}
