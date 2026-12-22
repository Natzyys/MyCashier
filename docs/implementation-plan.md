# Rencana implementasi MyCashier

## Pendekatan

Web responsif menggunakan Node.js dan SQLite dipilih untuk menjalankan MVP tanpa pemasangan layanan database tambahan. Aplikasi seluler khusus memerlukan distribusi tersendiri. Layanan terpusat menjadi tahap berikutnya untuk penggunaan lintas perangkat.

## Tahapan

- [x] Tetapkan kebutuhan dan kriteria penerimaan dalam `docs/prd-refined.md`.
- [x] Buat pengujian arus kas dan persediaan di `test/business.test.js`.
- [x] Implementasikan penyimpanan serta transaksi penjualan, restock, koreksi, dan katalog di `business.js`.
- [x] Hubungkan antarmuka dan penyimpanan melalui `server.js` serta `public/app.js`.
- [x] Buat dashboard, navigasi responsif, formulir, riwayat, dan indikator stok di `public/style.css` dan `public/index.html`.
- [x] Tambahkan ekspor CSV, cetak laporan, serta pengingat browser saat halaman terbuka.
- [ ] Uji waktu pencatatan bersama kasir dan pemilik dengan data usaha nyata.
- [ ] Rencanakan penerapan akun dan peran, penyimpanan terpusat, cadangan, serta push perangkat untuk penggunaan multiuser.

## Verifikasi

Jalankan `npm test`. Periksa penjualan melebihi stok, pengeluaran restock, koreksi tanpa alasan, dan perubahan status stok. Jalankan `npm start` untuk meninjau alur antarmuka.
