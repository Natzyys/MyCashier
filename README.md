# MyCashier

MVP kasir dan pencatatan usaha kecil berbahasa Indonesia. Aplikasi web responsif ini menyimpan data di SQLite lokal.

## Menjalankan

Gunakan Node.js 24 atau lebih baru.

```powershell
npm install
npm start
```

Buka http://localhost:3000. Untuk port lain, atur `PORT` sebelum menjalankan.

## Pengembangan

Katalog contoh berisi menu coffee shop dengan foto lokal. Halaman Kasir POS menyediakan pencarian, kategori, keranjang, dan pembayaran. Foto dapat dipilih saat mengubah barang. Kredit dan lisensi foto tersedia di `public/photo-credits.html`.

Data contoh lama yang sudah memiliki riwayat dipertahankan sebagai persediaan di luar POS. Pengaturan **Tampilkan di POS** dapat diubah melalui formulir barang.

## Vercel

Deployment Vercel membangun versi demo dengan penyimpanan browser. Setiap browser memiliki data sendiri dan penghapusan data browser menghapus riwayat demo. Untuk operasional bersama, diperlukan backend database terpusat. Jalankan lokal dengan `npm run dev` untuk menggunakan SQLite.

Frontend menggunakan React, TypeScript, dan Vite. Jalankan `npm run dev` untuk server pengembangan dengan pembaruan antarmuka otomatis. Backend dan database SQLite tetap menggunakan Node.js.

```powershell
npm run build
npm test
```

Antarmuka menggunakan GSAP untuk transisi halaman, dialog, dan notifikasi singkat. Setiap animasi berlangsung maksimal 360 ms dan mengikuti preferensi sistem untuk mengurangi gerakan.

Saat basis data baru dibuat, aplikasi mengisi contoh barang dan transaksi. Untuk memulai dengan basis data kosong, jalankan pertama kali dengan `$env:DEMO_DATA='0'`. Data tersimpan di `data/mycashier.sqlite` dan tetap tersedia setelah aplikasi ditutup.

## Alur

- **Dashboard** menampilkan ringkasan arus kas, grafik, dan stok yang perlu perhatian.
- **Barang** menyediakan katalog, pengarsipan, serta koreksi stok dengan alasan.
- **Kasir POS** mencatat penjualan, menghitung total dan kembalian, lalu mengurangi stok dan mencatat pemasukan.
- **Restock** menambah stok dan mencatat pengeluaran berdasarkan jumlah dan harga beli.
- **Keuangan** menerima pencatatan manual serta filter periode, jenis, kategori, dan metode.
- **Notifikasi** menampilkan stok menipis dan habis, dengan aksi restock langsung. Pengingat browser harian tersedia ketika halaman dibuka dan izin notifikasi diberikan.
- **Laporan** menyediakan CSV dan cetak melalui dialog browser, termasuk pilihan simpan sebagai PDF jika tersedia.

## Pengujian

```powershell
npm test
```
d
## Batasan MVP

Versi ini berjalan pada satu komputer dengan database lokal. Akun pemilik/kasir, pembatasan peran, sinkronisasi database terpusat, cadangan otomatis, dan push saat aplikasi tertutup belum tersedia. Jangan gunakan sebagai layanan publik atau sistem multiuser sebelum kebutuhan tersebut dipenuhi. Kuantitas barang menggunakan bilangan bulat.

Dokumen pendamping tersedia di `docs/prd-refined.md` dan `docs/implementation-plan.md`.
