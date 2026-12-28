# Stock Opname — Plataran Indonesia

Webapp stock opname untuk dipakai di lapangan (HP), berjalan penuh tanpa internet setelah dibuka sekali.

## Isi repo

| File | Fungsi | Perlu diubah? |
|---|---|---|
| `index.html` | Seluruh aplikasi (tampilan + logika) | Hanya saat ada perbaikan/fitur baru |
| `sw.js` | Membuat app tetap bisa dibuka tanpa sinyal | Naikkan nomor `CACHE` setiap `index.html` berubah |
| `manifest.json` | Agar app bisa ditambahkan ke layar utama HP | Tidak |
| `master/<UNIT>.json` | Daftar item per unit | **Ya — diganti tiap bulan** |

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
2. Periksa tabel hasil parsing yang muncul (jumlah item per kategori dan per store).
3. Tekan **Buat Berkas Daftar Item untuk Diunggah ke Server** → dihasilkan `<UNIT>.json`, tanpa qty sistem dan harga.
4. Unggah file itu ke folder `master/` di repo (menimpa file bulan lalu).
   Hanya unit yang ada di folder ini yang muncul di pilihan petugas.
5. Bila selisih akan dihitung di laptop Cost Control lain: **Buat Berkas Qty Sistem** → `QTY_<UNIT>_<PERIODE>.json`,
   lalu di laptop itu buka layar impor → **Muat Berkas Qty Sistem**. **Berkas QTY jangan diunggah ke repo**, karena repo publik.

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
- **Setiap kali `index.html` diperbarui, naikkan `CACHE` di `sw.js`** (misalnya `so-plataran-v21` → `v22`).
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
