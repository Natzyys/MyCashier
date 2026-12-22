# MyCashier — PRD hasil penyempurnaan

## Tujuan

Membantu pemilik UMKM dan kasir mencatat arus kas, penjualan, dan persediaan dalam satu aplikasi. Target pencatatan transaksi atau restock kurang dari 15 detik perlu diuji bersama pengguna.

## Kebutuhan dan kriteria penerimaan

| Area       | Kriteria                                                                                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keuangan   | Pemasukan dan pengeluaran manual tercatat dengan kategori, nominal, metode, waktu, dan catatan. Ringkasan menghitung pemasukan dikurangi pengeluaran untuk periode terpilih. |
| Produk     | Pengguna dapat menambah, melihat, mengubah, dan mengarsipkan barang dengan nama, SKU opsional, kategori, satuan, harga beli/jual, stok, dan minimum.                         |
| Restock    | Konfirmasi beberapa barang menambah stok dan menghasilkan satu pengeluaran sebesar jumlah harga beli kali kuantitas.                                                         |
| POS        | Penjualan beberapa barang mengurangi stok dan mencatat pemasukan. Kembalian tunai dihitung dari uang diterima. Stok tidak cukup membatalkan seluruh penjualan.               |
| Koreksi    | Perubahan hasil hitung memerlukan alasan dan masuk ke riwayat pergerakan.                                                                                                    |
| Peringatan | Stok pada atau di bawah minimum ditandai menipis, dan nol ditandai habis. Daftar menyediakan aksi restock dengan barang terpilih.                                            |
| Laporan    | Arus kas dan rekap stok dapat diunduh sebagai CSV dan dicetak atau disimpan sebagai PDF melalui browser.                                                                     |
| Data       | Riwayat dan stok bertahan setelah aplikasi dimulai ulang. Perubahan terkait penjualan dan restock disimpan bersama.                                                          |

## Ruang lingkup lanjutan

PRD awal juga meminta akun pemilik dan kasir dengan akses berbeda, database terpusat untuk pergantian perangkat, serta push ke perangkat. Implementasi lokal saat ini belum memenuhi kebutuhan tersebut. Pengingat browser berjalan ketika halaman terbuka. Pengukuran penurunan stockout dan waktu input membutuhkan uji lapangan.

## Keputusan penyempurnaan

Saldo bersih berarti selisih arus kas, sehingga modal dan restock tetap termasuk dalam hitungan. Laba akuntansi memerlukan perhitungan HPP dan biaya yang lebih lengkap. Barang diarsipkan agar riwayat tetap dapat dibaca. Harga dan nominal menggunakan rupiah bulat. Kuantitas awal menggunakan satuan bulat, termasuk untuk kategori kg dan liter.
