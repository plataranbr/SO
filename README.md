# Stock Opname — Plataran Indonesia

Webapp stock opname untuk dipakai di lapangan (HP), berjalan penuh tanpa internet setelah dibuka sekali.

## Isi repo

| File | Fungsi | Perlu diubah? |
|---|---|---|
| `index.html` | Seluruh aplikasi (tampilan + logika) | Hanya saat ada perbaikan/fitur baru |
| `sw.js` | Membuat app tetap bisa dibuka tanpa sinyal | Naikkan nomor `CACHE` setiap `index.html` berubah |
| `manifest.json` | Agar app bisa ditambahkan ke layar utama HP | Tidak |
| `master/<UNIT>.json` | Daftar item per unit | Terganti sendiri setelah impor SOH |
| `server/KirimItem.gs` | Salinan kode layanan kirim yang dipasang di Google Apps Script | Hanya saat ada perbaikan |

## Pemasangan (sekali saja)

1. Buat repo baru di GitHub, pilih **Public**.
2. **Add file → Upload files** → unggah `index.html`, `sw.js`, `manifest.json`.
3. Buat folder `master` (saat upload, ketik `master/PLD.json` pada nama file) → unggah file master tiap unit.
4. **Settings → Pages** → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)` → **Save**.
5. Tunggu ±2 menit. Alamat app: `https://<username>.github.io/<nama-repo>/`

## Pekerjaan rutin tiap bulan (Cost Control)

1. Buka app → **Menu Cost Control** → **Import Master Item dari file SOH** → pilih unit, pilih file Onhand VHP
   (`.txt` untuk VHP desktop, `.csv` untuk VHP cloud).
   Periode terbaca otomatis dari isi file `.txt`. File `.csv` VHP cloud **tidak memuat tanggal**,
   sehingga periode harus dipilih manual dan akan dimintakan konfirmasi.
2. Daftar item langsung dikirim ke server. Tunggu sampai tertulis **Sudah bisa dimuat di HP** (biasanya beberapa menit).
   Bila isinya janggal (unit baru, periode mundur, item berkurang banyak, store hilang, kemungkinan salah unit, atau unit dan periode itu
   sudah pernah dikirim), app bertanya dulu sebelum mengirim.
3. Periksa tabel hasil parsing di bawahnya (jumlah item per kategori dan per store).
4. Untuk memeriksa semua unit atau mengulang kiriman yang gagal: **Menu Cost Control → Kirim Daftar Item ke HP Petugas**.
   Mengirim ulang isi yang sama tidak mengubah apa pun.
5. Bila selisih akan dihitung di laptop Cost Control lain: **Buat Berkas Qty Sistem** → `QTY_<UNIT>_<PERIODE>.json`,
   lalu di laptop itu buka layar impor → **Muat Berkas Qty Sistem**. **Berkas QTY jangan diunggah ke repo**, karena repo publik.

Bila pengiriman gagal: **Buat Berkas Daftar Item** → unggah `<UNIT>.json` ke folder `master/` (menimpa file bulan lalu).

GitHub Pages membatasi sekitar 10 kali tayang per jam. Bila semua unit dikirim sekaligus, unit terakhir bisa tayang lebih lambat.

## Memasang pengiriman otomatis (sekali saja)

Alurnya: app → Google Apps Script → GitHub. Kunci GitHub disimpan di Apps Script saja. **Jangan menulisnya di repo, di app, atau di chat.**

**A. Kunci GitHub** (login sebagai pemilik repo)
1. Klik foto profil → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Token name: `SO kirim item`. Expiration: **Custom**, pilih tanggal setahun lagi.
3. Repository access: **Only select repositories** → pilih **SO** saja.
4. Permissions → Repository permissions → **Contents**: **Read and write**. Yang lain dibiarkan.
5. **Generate token**, lalu salin. Kunci hanya ditampilkan sekali.

**B. Apps Script**
1. Buka `script.google.com` → **New project**, beri nama `SO Kirim Item`.
2. Hapus isi `Code.gs`, tempel seluruh isi `server/KirimItem.gs`, simpan.
3. **Project Settings** (ikon roda gigi) → **Script Properties** → **Add script property** → Property `GITHUB_TOKEN`, Value kunci dari langkah A → **Save script properties**.
4. Kembali ke **Editor**, pilih fungsi **siapkan** → **Run**, setujui izinnya
   (bila muncul *Google hasn't verified this app*: **Advanced → Go to SO Kirim Item**). Di **Execution log** muncul `KODE KIRIM: …`.
5. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone** (bukan *Anyone with Google account*). Deploy, lalu salin alamat yang diakhiri `/exec`.

**C. Laptop Cost Control**
1. App → **Menu Cost Control → Kirim Daftar Item ke HP Petugas**.
2. Isi alamat layanan dan kode kirim → **Simpan dan Uji Sambungan**.
3. Laptop Cost Control lain cukup mengulangi bagian C dengan alamat dan kode yang sama.

Bila kunci GitHub kedaluwarsa: buat kunci baru (bagian A), lalu ganti nilai `GITHUB_TOKEN`. Tidak perlu deploy ulang.
Sesudahnya tekan **Simpan dan Uji Sambungan** di app untuk memastikan kunci baru bisa menulis.

Bila kode kirim bocor: jalankan fungsi **gantiKode**, lalu isi kode baru di laptop.

Bila `KirimItem.gs` berubah: tempel kode baru, lalu **Deploy → Manage deployments → Edit → Version: New version**.
Jangan **New deployment**, karena alamatnya ikut berganti.

## Menggabungkan hasil dan menghitung selisih (Cost Control)

1. Pakai perangkat yang sudah memproses SOH (atau memuat berkas QTY) unit dan periode tersebut.
2. **Cadangkan, Pulihkan, dan Gabungkan Data** → pilih berkas `.json` dari petugas → **Periksa Berkas**.
   Layar menunjukkan item baru, item yang sudah pernah masuk, dan item yang dihitung dua orang.
3. Untuk item yang dihitung dua orang, pilih: jumlahkan, pakai angka perangkat, atau pakai angka berkas. Lalu setujui penggabungan. Berkas yang sama boleh diproses berulang kali; angkanya tidak berlipat.
4. **Mulai Perhitungan** → pilih unit dan store → **Selesai dan Laporan** → **Unduh Berkas Excel**.
   Kolom `Qty Sistem` dan `Selisih` terisi di sini.

## Pekerjaan petugas SO

1. Buka link app **saat masih ada sinyal**. Disarankan: menu browser → *Tambahkan ke Layar Utama*.
2. **Mulai Stock Opname** → pilih unit → daftar item terunduh otomatis → pilih store bagiannya → isi nama petugas (wajib) → hitung.
   Sejak daftar item terunduh, app tidak butuh internet lagi.
3. Kalau app ditutup, layar awal menyediakan tombol **Lanjutkan** ke sesi terakhir.
   Layar hanya menunjukkan penanda **Ada saldo**, bukan angka stok sistem.
4. Salah ketik: tekan **riwayat** pada item, lalu **batalkan** angka yang salah. Koreksi tetap tercatat.
5. Selesai → **Buka Laporan PDF** (laporan + tanda tangan + foto), **Unduh Berkas Excel (.xlsx)**, dan
   **Cadangkan Sesi Ini (.json)** → kirim ke Cost Control.
   Tanda tangan gugur otomatis bila angka, keterangan, atau nama diubah sesudahnya.

Di iPhone: buka link di **Safari** → **Bagikan** → **Tambah ke Layar Utama**, lalu selalu mulai dari ikon itu.
Data di ikon Layar Utama terpisah dari data di Safari.

## Pengaman periode

- Hasil hitung disimpan per **unit + periode + store**, sehingga data bulan lalu tidak pernah
  tercampur ke bulan berjalan.
- Layar awal menampilkan status kesiapan tiap unit beserta periodenya; periode yang bukan bulan
  berjalan ditandai peringatan.
- Bila Cost Control mengunggah master versi lebih baru, app menawarkan pembaruan saat unit dipilih
  (perlu sinyal). Sesi yang sedang berjalan tetap memakai periodenya sendiri.

## Catatan penting

- **File master tidak memuat harga maupun qty sistem.** Repo GitHub Pages bersifat publik. File hanya memuat penanda
  ada saldo (1/0). File master format lama tetap bisa dipakai; angkanya diubah menjadi penanda saat diunduh. Kolom `Price` dan `Amount` pada file export akan berisi 0 dan diisi oleh makro
  Report Cost Control lewat pencocokan ArtNo.
- **Setiap kali `index.html` diperbarui, naikkan `CACHE` di `sw.js`** (misalnya `so-plataran-v22` → `v23`).
  Bila tidak, HP petugas akan tetap memakai versi lama yang tersimpan.
- Data hitung tersimpan di HP masing-masing (IndexedDB). Lakukan **Backup JSON** berkala,
  terutama di iPhone, karena penyimpanan situs dapat dihapus sistem bila lama tidak dibuka.
- Penjumlahan qty berlaku **di dalam satu store**: item yang ditemukan di dua tempat pada store yang sama
  ditambahkan, sedangkan store lain tetap tercatat terpisah.
- Setiap angka tersimpan sebagai entri dengan nama petugas dan waktu.

## Format kolom file export (kontrak dengan Report Cost Control)

Kolom A–H tidak boleh berubah karena dibaca oleh makro:

`ArtNo | Description | Unit | Qty Fisik | Price | Amount | Catatan | Ada Foto (Y/N)`

Kolom tambahan setelahnya: `Store | Qty Sistem | Selisih | Terdaftar di Store | Status | Kode Unit | Periode |
Petugas | Hitung Pertama | Hitung Terakhir | Riwayat Input`.

`Qty Sistem` dan `Selisih` **kosong** pada Excel dari HP petugas, dan terisi pada Excel dari perangkat Cost Control.

`Terdaftar di Store` hanya terisi bila item ditemukan di store yang berbeda dari pendaftarannya
di sistem. Qty dicatat atas nama store tempat barang secara fisik ditemukan, sehingga item tersebut
akan tampak *lebih* di store penemu dan *kurang* di store asal — keduanya perlu direkonsiliasi
oleh Report Cost Control.
