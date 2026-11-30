# GasHub Project-Specific Guardrails

Aturan ini berlaku mutlak di seluruh kode proyek **GasHub** tanpa pengecualian:

## 1. Tipografi, Ukuran, & Kontras (Ramah Orang Tua)
- **Font Tunggal:** Wajib menggunakan `Host Grotesk`.
- **Ketebalan Huruf:** Default `font-normal` (400), maksimal `font-medium` (500). **Dilarang keras** menggunakan `font-semibold`, `font-bold`, `font-extrabold`, atau `font-black`.
- **Ukuran Teks Minimal:** Minimal `text-base` (16px) pada elemen apa pun. **Dilarang keras** menggunakan `text-xs`, `text-sm`, atau ukuran piksel di bawah `16px`.
- **Kontras Bacaan:** Hindari teks pudar/abu-abu muda (`text-gray-400` / `text-zinc-400` dilarang untuk informasi). Gunakan `text-zinc-900` untuk teks utama dan minimal `text-zinc-600`/`text-zinc-700` untuk teks sekunder.
- **Bahasa Antarmuka:** Bahasa Indonesia sehari-hari yang sederhana dan lugas. Cukup sebut produk sebagai **Gas** atau **Tabung** (hanya 1 jenis gas).

## 2. Aturan Visual & Komponen UI (Anti-AI Slop)
- **Prioritas Styling:** Utamakan utility class Tailwind CSS v4 terlebih dahulu sebelum membuat custom CSS.
- **Ikon Tunggal:** Hanya gunakan `@solar-icons/react`.
- **Elemen Terlarang:**
  - Dilarang memakai `rounded-full` pada tombol atau input (gunakan `rounded-md` atau `rounded-lg`).
  - Dilarang memakai tanda titik/dot (`•`) di dalam teks maupun di dalam badge.
  - Dilarang memakai badge dekoratif berlebihan dan shadow kartu berat (`shadow-lg`, `shadow-xl`); utamakan border tipis tegas (`border border-zinc-200`).
  - Dilarang memakai `<select>` atau `<input type="date">` bawaan browser; wajib gunakan komponen custom `CustomSelect` dan `CustomDatePicker`.
- **Spacing:** Buat jarak antar elemen rapat-proporsional (`gap-2`, `gap-3`, `p-3`, `p-4`), hindari jarak yang terlalu renggang (*loose*).
- **Modal Konsisten:** Setiap modal wajib memiliki ukuran minimal (`min-w-[340px] sm:min-w-[460px] min-h-[240px] max-h-[85vh] overflow-y-auto`) dan judul pendek berpola seragam.
- **State & 404 Tanpa Ikon/Card:**
  - Semua daftar/bagian wajib memiliki `loading`, `empty`, `error`, `success`, dan `edge-case` state.
  - `Empty state` dan `Error state` **hanya boleh berisi teks utama dan sub-teks** (tanpa ikon).
  - Halaman `404 Not Found` **hanya berisi teks dan tombol kembali**, tanpa elemen UI Card.

## 3. Input, Formatter, & Perhitungan Akurat
- **Format Uang:** Wajib memakai awalan `Rp. ` diikuti pemisah titik ribuan (`Rp. 20.000`).
- **Semua Input Angka:** Wajib memformat pemisah 3 digit secara *live* saat diketik (`10.000`) baik untuk nominal uang, harga, maupun jumlah tabung, lalu di-parse menjadi *integer* murni.
- **Anti-Bug Desimal:** Seluruh kalkulasi uang, stok, keuntungan, dan hutang wajib memakai bilangan bulat (*integer* / PostgreSQL `BIGINT`).
- **Sanitasi & Validasi Input:** Wajib memasang *trim*, anti spasi ganda, anti emoji, anti injeksi/karakter asing di semua input/textarea, lengkap dengan *inline error* di bawah tiap field serta *debounce* + *loader* pada kolom pencarian.

## 4. Keamanan OWASP & Kualitas Kode
- Selalu gunakan *path alias* (`@/`, `@components/`, `@features/`, `@hooks/`, `@services/`, `@utils/`, `@constants/`, `@lib/`).
- Batas ukuran file maksimal ±120–150 baris; pisahkan View, Modal, Hook/State, dan Service.
- `transaksi_stok` wajib *append-only* (tanpa `UPDATE`/`DELETE` reguler), `created_by` wajib dari `auth.uid()` di level DB, mutasi stok wajib memakai RPC dengan `FOR UPDATE`, dan Login/Reset Password wajib dilindungi Cloudflare Turnstile.

