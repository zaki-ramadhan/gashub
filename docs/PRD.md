# Product Requirements Document (PRD) — GasHub

## 1. Gambaran Umum & Tujuan Produk
**GasHub** adalah aplikasi web pencatatan usaha penjualan tabung gas (1 jenis produk) yang dirancang khusus untuk **orang tua pemilik usaha**. Fokus utama aplikasi ini adalah **kemudahan pemakaian maksimal**: bahasa sehari-hari yang langsung dimengerti, tampilan bersih berteks jelas, alur sangat dangkal (*shallow flow*), serta perhitungan stok, hutang pelanggan, dan keuangan yang akurat secara *real-time*.

---

## 2. Jawaban & Keputusan Arsitektur Utama

### A. Konsep Halaman: All-in-One Dashboard (Rekomendasi: **Sangat Setuju**)
Menggunakan konsep **Satu Dasbor Terpadu (All-in-One Workspace)** adalah pilihan paling tepat untuk orang tua karena:
- **Tanpa Menu Berlapis (Zero Depth Flow):** Orang tua tidak perlu menghafal letak menu *sidebar* atau tersesat di halaman dalam.
- **Semua Aksi Utama di Depan Mata:** Tombol `+ Jual Gas`, `+ Gas Masuk`, dan `+ Bayar Hutang` selalu muncul di bagian atas layar.
- **Hanya 3 Rute di Seluruh Web:**
  1. `/masuk` — Halaman Login (dilindungi Cloudflare Turnstile).
  2. `/` — Halaman Dasbor Utama (memuat ringkasan angka + 3 tab datar: **Transaksi & Stok**, **Pelanggan & Hutang**, **Arus Uang**).
  3. `*` — Halaman Tidak Ditemukan (404) polos berisi teks dan 1 tombol kembali ke Dasbor (tanpa kartu/card).

### B. Pilihan Database: **Supabase (PostgreSQL)** vs Firestore
**Keputusan: Gunakan Supabase (PostgreSQL), bukan Firestore.**
- **Alasan Teknis & Keamanan:** Pencatatan stok tabung, cicilan hutang, dan selisih uang wajib memiliki transaksi atomik (`ACID`), penguncian baris (`SELECT ... FOR UPDATE`) agar stok tidak minus saat diklik bersamaan, tipe angka bulat `BIGINT` bebas bug desimal, serta aturan *append-only* pada `transaksi_stok` (sesuai standar OWASP yang ditetapkan). Firestore (NoSQL) tidak mendukung SQL RPC `FOR UPDATE` dan rawan selisih rekapitulasi saldo.
- **Solusi Masalah Supabase Free Tier Auto-Pause (7 Hari Tidak Aktif):**
  Kita pasang **GitHub Actions Cron Job gratis** (berjalan otomatis tiap 3 hari sekali melakukan ping ringan ke endpoint Supabase). Dengan cara ini, database **100% tetap aktif selamanya secara gratis** meskipun usaha sedang libur lebih dari seminggu.

### C. Pilihan Hosting & Cloudflare: **Cloudflare Pages + Cloudflare Turnstile**
**Keputusan: Deploy gratis di Cloudflare Pages.**
- Gratis tanpa batas *bandwidth* komersial wajar, sangat ringan untuk React + Vite SPA, dan mendukung *custom routing* SPA (`_redirects`) lebih rapi daripada GitHub Pages.
- Langsung satu akun dengan **Cloudflare Turnstile** (wajib dipakai untuk proteksi form Login dan Reset Password tanpa CAPTCHA tebak gambar yang menyulitkan orang tua).

---

## 3. Profil Pengguna & Prinsip Bahasa (UX Ramah Orang Tua)

| Aspek | Aturan Ketat di GasHub | Contoh Penerapan |
| :--- | :--- | :--- |
| **Istilah Produk** | Hanya 1 jenis gas. Cukup sebut **Gas** atau **Tabung**. | `Sisa 24 Tabung`, `Jumlah Tabung`, bukan *Varian LPG 3kg Subsidi SKU-01*. |
| **Istilah Menu & Fitur** | Gunakan bahasa warung/usaha harian, hindari istilah akuntansi/IT. | Gunakan **Hutang Pelanggan** (bukan *Piutang Usaha*), **Untung Bersih** (bukan *Net Margin*), **Uang Masuk / Keluar** (bukan *Cashflow Mutation*). |
| **Gaya Pesan & Error** | Pendek, jelas, sopan, menyebutkan sebab dan solusi langsung. | *"Stok gas kurang. Sisa saat ini 5 tabung."* (Bukan *"Error 422: Insufficient inventory payload"*). |
| **Kedalaman Klik** | Maksimal **1 lapis modal** dari layar utama. | Dilarang ada modal di dalam modal (*nested modal*) atau sub-halaman bertingkat. |

---

## 4. Fitur Fungsional Inti

### 4.1 Pencatatan Stok Gas (Masuk, Keluar, & Penyesuaian)
- **Gas Masuk (Belanja Stok):** Input jumlah tabung masuk, harga beli per tabung, opsional pembaruan harga jual acuan, dan catatan singkat. Otomatis menambah stok tabung dan mencatat `Uang Keluar` di arus kas.
- **Gas Keluar (Penjualan):** Input jumlah tabung terjual, harga jual per tabung (otomatis terisi harga acuan tapi bisa disesuaikan), nama pembeli/pelanggan, dan nominal uang yang dibayarkan saat itu.
- **Koreksi Stok (Append-Only):** Sesuai aturan keamanan, riwayat stok tidak bisa diedit/dihapus. Jika salah hitung fisik (misal tabung bocor/retur), pengguna memakai tombol **Sesuaikan Stok** (`Tambah` / `Kurang` + alasan singkat) yang tercatat sebagai baris penyesuaian baru.

### 4.2 Penjualan Lunas, Hutang, & Cicilan
- Saat mencatat penjualan, sistem otomatis menghitung `Total Tagihan = Jumlah Tabung × Harga Jual`.
- Pilihan cepat cara bayar:
  - **Bayar Lunas:** Nominal bayar otomatis sama dengan total tagihan (`Status: Lunas`).
  - **Bayar Sebagian (Cicil) / Hutang Penuh:** Pengguna mengetik nominal uang yang diterima sekarang (boleh `0` jika hutang penuh). Sistem otomatis menghitung `Sisa Hutang` dan mewajibkan memilih nama pelanggan terdaftar.
- **Pembayaran Cicilan/Pelunasan:** Dari tab **Pelanggan & Hutang**, cukup klik tombol `Bayar Hutang` pada pelanggan/pesanan terkait, ketik nominal uang yang dibayar (atau klik tombol bantu `Lunasi Semua`), maka sisa hutang langsung berkurang dan tercatat ke `Uang Masuk`.

### 4.3 Manajemen Pelanggan & Riwayatnya
- Mencatat daftar pelanggan tetap: `Nama Pelanggan` (wajib), `Nomor HP` (opsional), `Catatan Alamat/Ciri` (opsional).
- Menampilkan total hutang aktif per pelanggan secara langsung.
- Klik satu baris pelanggan membuka panel/modal ringkas berisi: daftar riwayat pembelian gas pelanggan tersebut, status bayar tiap transaksi, dan riwayat tanggal cicilan pembayarannya.
- Pencarian nama pelanggan dilengkapi **debounce 300ms** dan indikator *loading* kecil di dalam kotak cari.

### 4.4 Laporan Keuangan, Keuntungan, & Selisih Kas
Menampilkan kartu ringkasan dengan filter periode tanggal (*Hari Ini*, *7 Hari Terakhir*, *Bulan Ini*, atau *Pilih Tanggal Custom*):
1. **Sisa Stok Gas:** Jumlah tabung siap jual saat ini (`... Tabung`).
2. **Uang Masuk:** Total uang tunai yang benar-benar diterima (penjualan tunai + uang muka cicilan + pembayaran hutang).
3. **Uang Keluar:** Total uang belanja stok gas + pengeluaran operasional lain (misal bensin/ongkos angkut).
4. **Selisih Uang (Uang Masuk − Uang Keluar):** Angka kas bersih yang dipegang di tangan pada periode tersebut (jelas bertanda surplus atau minus).
5. **Keuntungan Penjualan:** Akumulasi `(Harga Jual Satuan − Harga Modal Satuan saat transaksi) × Jumlah Tabung Terjual`.
6. **Total Hutang Belum Dibayar:** Total uang pelanggan di luar yang masih harus ditagih.

---

## 5. Standar UI/UX & Desain Visual (Strict Anti-Slop)

1. **Tipografi:**
   - Satu-satunya font: **`Host Grotesk`**.
   - Ketebalan huruf (*font-weight*): Seluruh teks menggunakan **`font-normal` (400)** secara bawaan; penekanan judul/angka penting maksimal menggunakan **`font-medium` (500)**. **Dilarang keras memakai `font-semibold` atau `font-bold`.**
   - Ukuran teks minimal: **`text-base` (16px)** di seluruh bagian web (label, tabel, pesan error, catatan). **Dilarang memakai `text-xs` atau `text-sm`.**
2. **Warna & Kontras Bacaan:**
   - Hindari warna teks abu-abu pudar yang menyulitkan mata orang tua. Gunakan kontras tajam (`text-zinc-900` untuk teks utama, `text-zinc-600` atau `text-zinc-700` untuk keterangan).
3. **Larangan Elemen Visual:**
   - **Tanpa Badge Berlebihan:** Status cukup teks tegas atau kotak berlatar lembut sederhana seperlunya, tanpa dekorasi ramai.
   - **Tanpa Tanda Dot (`•`):** Dilarang memakai titik pemisah/indikator dot baik di dalam teks maupun di dalam status/badge.
   - **Tanpa Shadow Berlebihan:** Kartu cukup memakai garis tepi bersih (`border border-zinc-200 bg-white`), hindari `shadow-lg`/`shadow-xl`.
   - **Tanpa Tombol `rounded-full`:** Seluruh tombol dan input menggunakan sudut tegas konsisten (`rounded-md` atau `rounded-lg`).
4. **Jarak Antar Elemen (Spacing):**
   - Rapat, rapi, dan menyatu (gunakan `gap-2`, `gap-3`, `p-3`, `p-4`), tidak terlalu renggang (*loose*) namun tetap aman diketuk jari di layar HP.
5. **Ikon:**
   - Wajib dan hanya menggunakan paket **`@solar-icons/react`**.
6. **Komponen Custom Konsisten:**
   - **Date Picker Custom** dan **Select / Dropdown Custom** buatan sendiri dengan Tailwind agar seragam di Windows, Android, maupun iOS (dilarang menggunakan `<select>` atau `<input type="date">` bawaan browser).
   - **Modal / Dialog Terstandar:** Memiliki lebar dan tinggi minimal tetap (`min-w-[340px] sm:min-w-[460px] min-h-[240px] max-h-[85vh] overflow-y-auto`) agar ukuran kotak tidak menciut aneh saat isinya sedikit. Judul modal pendek dan berpola seragam: *Catat Jual Gas*, *Catat Gas Masuk*, *Catat Bayar Hutang*, *Tambah Pelanggan*, *Sesuaikan Stok*.
7. **State Kosong, Error, Loading, & 404:**
   - Setiap bagian data wajib menangani 5 kondisi: **Loading** (kerangka *skeleton* / pemuat jelas), **Empty** (kosong), **Error** (gagal muat + tombol coba lagi), **Success** (data tampil), dan **Edge-case** (nama/catatan panjang dipotong rapi tanpa merusak tabel).
   - **Empty State & Error State hanya berupa teks judul dan sub-teks singkat — dilarang memakai ikon/gambar.**
   - **Halaman 404 Not Found:** Hanya susunan teks jelas dan 1 tombol kembali ke halaman utama — **tanpa elemen Card/kotak pembungkus**.

---

## 6. Standar Formatter, Kalkulasi, Input, & Validasi

1. **Formatter Terpusat (`@utils/formatters`):**
   - **Uang:** Selalu diawali **`Rp. `** diikuti pemisah ribuan titik (`Rp. 20.000`, `Rp. 1.500.000`).
   - **Input Angka Live (Semua Field Angka):** Baik input jumlah tabung, harga, maupun nominal bayar otomatis memformat titik tiap 3 digit saat diketik (`12.500`) dan mengubahnya kembali menjadi angka bulat murni (`12500`) saat disimpan.
   - **Tanggal Humanis:** Format mudah dibaca orang tua, misal `Hari ini, 14:20`, `Kemarin, 09:15`, atau `30 Nov 2026, 08:30`.
2. **Akurasi Perhitungan Mutlak:**
   - Dilarang menggunakan angka pecahan/desimal (*floating point*) untuk uang dan stok. Semua perhitungan memakai bilangan bulat (*integer* Rupiah di JS & `BIGINT` di PostgreSQL) sehingga tidak pernah terjadi selisih `0.0000001` atau pembulatan meleset.
3. **Sanitasi & Keamanan Input (`@utils/sanitize`):**
   - *Auto-trim* spasi depan/belakang saat *blur* dan *submit*.
   - *Anti-double space* (mengubah spasi ganda beruntun menjadi 1 spasi).
   - *Anti-emoji* & *anti-karakter aneh* di luar konteks kolom (misal kolom angka hanya menerima digit `0-9`; kolom telepon hanya digit; kolom nama/catatan menolak karakter kurung sudut `< >`, karakter kontrol, dan skrip injeksi).
4. **Penanganan Error Form Berlapis:**
   - Setiap input menampilkan **inline error** tepat di bawah kolomnya dengan warna merah kontras dan garis tepi merah saat tidak valid.
   - Bagian atas tombol simpan pada form menampilkan **pesan error form** singkat jika pengiriman ditolak server/jaringan.

---

## 7. Real-Time & Manajemen Cache

Menggunakan kombinasi **TanStack Query** + **Supabase Realtime**:
- **Masa Aktif Cache (`staleTime`):** `60 detik` — membuka ulang tab atau modal terasa instan tanpa jeda *loading* berulang.
- **Masa Simpan Memori (`gcTime`):** `10 menit` — menjaga pemakaian RAM tetap ringan di HP orang tua.
- **Sinkronisasi Real-Time Otomatis:** Saat ayah dan ibu membuka web bersamaan di dua HP berbeda, setiap transaksi baru otomatis mengirim sinyal *WebSocket* Supabase yang langsung memperbarui (*invalidate*) cache stok, daftar pesanan, dan saldo uang di layar kedua tanpa tekan tombol *refresh*.
- **Pemulihan Koneksi:** Otomatis menyegarkan cache saat koneksi internet HP kembali menyambung (`refetchOnReconnect: true`) dan menonaktifkan tombol kirim selama proses berlangsung (anti kirim ganda / *idempotent UX*).

---

## 8. Keamanan Ketat (OWASP & Business Logic Enforcement)

1. **OWASP A01 & A08 (Kontrol Akses & Integritas Audit):**
   - Tabel `transaksi_stok` dikunci **Append-Only** melalui RLS dan *Database Trigger* (`BEFORE UPDATE OR DELETE RAISE EXCEPTION`). Peran `kasir` maupun operasi reguler tidak bisa mengubah atau menghapus sejarah stok; koreksi wajib lewat entri penyesuaian baru (`rpc_koreksi_stok`).
   - Kolom `created_by` diisi paksa di level database memakai `auth.uid()` lewat *Before Insert Trigger* — server tidak pernah mempercayai `user_id` kiriman dari browser/React.
2. **OWASP A03 & A04 (Anti-Injeksi & Anti-Race Condition):**
   - Seluruh fungsi RPC PostgreSQL ditulis dengan parameter bertipe ketat tanpa penggabungan *raw string SQL*.
   - Seluruh mutasi stok dan pembayaran hutang memakai penguncian baris **`FOR UPDATE`** (`rpc_catat_gas_masuk`, `rpc_catat_penjualan_gas`, `rpc_bayar_hutang`, `rpc_koreksi_stok`) sehingga stok mustahil menjadi minus walaupun diklik berbarengan.
3. **OWASP A05 & A07 (Konfigurasi, Auth, & Audit Dependency):**
   - Form Login dan Reset Password dilindungi verifikasi **Cloudflare Turnstile**.
   - Kunci rahasia hanya disimpan di `.env` (diabaikan oleh `.gitignore`); hanya *public anon key* & *site key* yang boleh memakai prefix `VITE_`.
   - Wajib menjalankan audit kerentanan paket (`npm audit --audit-level=high` / `pnpm audit --audit-level=high`) sebelum rilis *build* produksi.

---

## 9. Tahapan Pengerjaan (Roadmap Dari Awal Sampai Jadi)

1. **Tahap 1 — Fondasi Styling & Paket Inti:**
   - Anda menginstal **Tailwind CSS v4.3** (`tailwindcss` & `@tailwindcss/vite`).
   - Instalasi library penunjang: `@solar-icons/react`, `@supabase/supabase-js`, `@tanstack/react-query`, `@marsidev/react-turnstile` (atau widget resmi Turnstile).
2. **Tahap 2 — Utilitas Dasar & Komponen UI Inti:**
   - Pembuatan formatter (`Rp. `, ribuan live, tanggal Indonesia), sanitizer input (anti-emoji, anti-injeksi, anti-double space), validator form, serta komponen atomik (`Button`, `Input`, `NumericInput`, `CustomSelect`, `CustomDatePicker`, `Modal`, `StateMessage`).
3. **Tahap 3 — Integrasi Database, Auth, & Cache Real-time:**
   - Eksekusi `supabase/schema.sql` di proyek Supabase, konfigurasi `.env`, pemasangan halaman Login + Turnstile, halaman 404 polos, serta *Realtime Cache Listener*.
4. **Tahap 4 — Perakitan Fitur Dasbor Utama:**
   - Kartu Ringkasan Keuangan & Stok + Filter Tanggal Custom.
   - Tab & Modal **Transaksi & Stok** (Jual Gas, Gas Masuk, Sesuaikan Stok).
   - Tab & Modal **Pelanggan & Hutang** (Daftar Pelanggan, Riwayat Order, Bayar Cicilan/Lunas).
   - Tab & Modal **Arus Uang** (Uang Masuk, Uang Keluar Operasional, Selisih Kas).
5. **Tahap 5 — Pengujian, Audit Keamanan, & Deploy:**
   - Uji akurasi hitung uang/hutang, uji responsif HP/Laptop, cek `oxlint`, cek `audit --audit-level=high`, pasang GitHub Cron Keep-Alive Supabase, lalu rilis ke **Cloudflare Pages**.

---

## 10. Rangkuman Simpel & To-The-Point (Intisari Proyek)

Bagian ini adalah pegangan cepat untuk memahami seluruh isi dokumen dan file proyek yang sudah disiapkan:

1. **Bentuk Aplikasi:** **1 Halaman Dasbor Semua-Dalam-Satu** (setelah Login) + halaman 404 polos. Sangat dangkal, berbahasa Indonesia sehari-hari untuk orang tua, hanya menyebut **Tabung / Gas** tanpa istilah teknis.
2. **Teknologi & Hosting Gratis:** **React + Vite + Tailwind v4.3** (Anda instal sendiri), ikon **`@solar-icons/react`**, database **Supabase PostgreSQL** (dijaga tetap hidup 24/7 gratis dengan GitHub Cron agar tidak kena *suspend*), dan di-hosting gratis di **Cloudflare Pages** + proteksi login **Cloudflare Turnstile**.
3. **Aturan Tampilan Wajib:** Font **`Host Grotesk`** saja, tebal huruf maksimal **`font-medium`**, ukuran huruf minimal **`text-base`**, warna teks kontras jelas, jarak elemen rapat-rapi, tombol tidak `rounded-full`, tanpa *dot* di teks/badge, tanpa *shadow* berat, *empty/error state* murni teks tanpa ikon, serta *DatePicker* & *Dropdown* dibuat *custom*.
4. **Aturan Input & Hitungan:** Semua uang berawalan **`Rp. `**, semua ketikan angka otomatis bertitik per 3 digit (`20.000`), semua hitungan memakai angka bulat murni (`BIGINT`) anti-meleset, dan semua teks otomatis bersih dari spasi ganda, emoji, maupun karakter berbahaya.
5. **Daftar File Penunjang yang Sudah Disiapkan:**
   - `docs/PRD.md` — Dokumen spesifikasi produk lengkap ini.
   - `docs/ARCHITECTURE.md` — Panduan struktur folder modular (anti *god-file*), daftar *path alias*, aturan *cache real-time*, dan langkah lanjutan setelah Anda memasang Tailwind v4.3.
   - `supabase/schema.sql` — Skema tabel PostgreSQL siap pakai lengkap dengan RLS, kunci *append-only* `transaksi_stok`, `auth.uid()` otomatis, dan RPC `FOR UPDATE` anti stok minus.
   - `.agents/rules/gashub-standards.md` — Aturan pengawal otomatis agar setiap kode yang dibuat ke depannya selalu patuh pada desain dan keamanan PRD ini.
   - `vite.config.js` & `jsconfig.json` — Konfigurasi *path alias* (`@/`, `@components/`, `@features/`, `@utils/`, dll.) agar import file selalu pendek dan rapi.
   - `.gitignore`, `.env.example`, & `reference/` — Pengaman file rahasia/sampah agar tidak bocor ke Git, serta folder khusus tempat Anda menaruh ide gambar desain.

