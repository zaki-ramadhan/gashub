# GasHub

Aplikasi pencatatan usaha penjualan gas yang dirancang sederhana, jelas, dan aman untuk penggunaan sehari-hari. Seluruh pencatatan stok tabung, penjualan, hutang pelanggan, hingga arus kas tersaji dalam satu dasbor terpadu yang terhubung ke database secara *real-time*.

## Fitur & Mekanisme Utama

### 1. Ringkasan Dasbor & Filter Periode
Menampilkan 6 kartu metrik utama dengan grafik tren (*sparkline*) halus dan filter periode laporan (termasuk rentang tanggal kustom):
- **Sisa Stok Gas** (jumlah tabung siap jual saat ini)
- **Uang Masuk** (pembayaran penjualan & cicilan masuk)
- **Uang Keluar** (belanja stok gas masuk & pengeluaran operasional)
- **Selisih Uang (Masuk - Keluar)**
- **Keuntungan Penjualan**
- **Total Hutang Pelanggan**

### 2. Transaksi & Stok
- **Jual Gas:** Mencatat penjualan tunai (lunas) maupun bayar sebagian/hutang untuk pelanggan terdaftar atau pembeli umum, lengkap dengan penguncian tombol anti *double-tap*.
- **Gas Masuk:** Mencatat penambahan stok tabung baru, memperbarui harga referensi beli/jual, dan otomatis mencatat arus uang keluar.
- **Koreksi Stok (`ADJUST_ADD` / `ADJUST_SUB`):** Menyesuaikan stok fisik tabung (misal tabung bocor, rusak, atau selisih hitung) **tanpa memengaruhi nilai uang masuk/keluar**.
- **Pembatalan Penjualan:** Membatalkan transaksi penjualan melalui dialog konfirmasi untuk mengembalikan stok dan menyesuaikan catatan terkait secara atomik.

### 3. Pelanggan & Hutang
- Kelola daftar pelanggan (tambah, ubah, *soft-delete*, dan pencarian cepat).
- Pantau total tagihan aktif per pelanggan, lihat detail riwayat pesanan & cicilan, serta catat **Bayar Hutang** per pelanggan hingga lunas.

### 4. Arus Uang & Pengeluaran Operasional
- Mencatat pemasukan dan pengeluaran usaha, termasuk penambahan serta penghapusan pengeluaran operasional (`OPERATIONAL`).
- Seluruh tabel data menggunakan area *scroll* dengan batas tinggi maksimal dan *sticky header* agar tetap nyaman dibaca saat data sudah banyak.

---

## Keamanan, Autentikasi, & Ketahanan Jaringan

- **Login Terproteksi:** Menggunakan Google Sign-In + pengecekan akun terdaftar (*allowlist*) serta verifikasi **Cloudflare Turnstile** (`/api/verify-turnstile`).
- **Isolasi Halaman Masuk:** Saat sesi belum ada atau berada di `/masuk`, proses *reload* hanya menampilkan *skeleton* halaman masuk (`AuthSkeleton`) sehingga layout dasbor tidak bocor.
- **Transaksi Atomik (RPC Supabase):** Mutasi data stok, penjualan, cicilan, dan pembatalan dijalankan secara atomik di server agar stok dan kas tetap konsisten.
- **Penanganan Offline & Sinyal Lambat:**
  - **Banner & Toast Status Jaringan:** Otomatis menampilkan banner peringatan saat internet putus (`offline`) dan menyinkronkan ulang data (`invalidateQueries`) saat koneksi kembali (`online`).
  - **Timeout & Fail-Fast:** Setiap request Supabase dan verifikasi Turnstile memakai batas waktu 15 detik (`AbortController`) dan gagal cepat jika perangkat sedang offline.
  - **Perlindungan Form & Retry:** Modal form tetap terbuka dengan isian utuh jika gagal karena gangguan jaringan, disertai tombol **Muat Ulang / Coba Lagi** pada setiap kartu/tabel yang gagal dimuat.
- **Notifikasi Toast Seragam:** Seluruh aksi autentikasi dan mutasi data memakai gaya warna konsisten (`success` hijau, `error` merah, `warn` kuning, `info` biru).

---

## PWA & Metadata

- **Installable Web App (`manifest.webmanifest`):** Mendukung pemasangan ke layar utama Android (*Add to Home Screen*) dengan tampilan `standalone` dan ikon khusus (`192x192`, `512x512`, dan `maskable`).
- **Open Graph & Privasi:** Dilengkapi metadata `og:title`, `og:description`, dan `og:image` untuk preview link saat dibagikan, serta `robots: noindex, nofollow` agar tidak terindeks mesin pencari publik.

---

## Tech Stack & Perintah

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, TanStack Query v5, Solar Icons
- **Backend & Hosting:** Supabase (PostgreSQL + RPC + Auth), Cloudflare Workers (`wrangler.jsonc`), Cloudflare Turnstile

```bash
npm run dev      # Jalankan server pengembangan lokal
npm run build    # Build produksi ke folder dist/
npm run lint     # Cek kualitas kode dengan oxlint
npm run preview  # Pratinjau hasil build produksi
```
