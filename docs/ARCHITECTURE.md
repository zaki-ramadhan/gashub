# Arsitektur Teknis & Standar Kode — GasHub

Dokumen ini menjadi pedoman teknis pengerjaan kode GasHub agar selalu **SSOT (Single Source of Truth)**, **modular**, **anti-redundan**, dan **anti God-File** (maksimal ±120–150 baris per file).

---

## 1. Struktur Folder Flat-First (Maksimal 3–4 Tingkat)

```text
gashub/
├── .agents/rules/          # Guardrails kualitas kode, komentar, Git, & aturan GasHub
├── .github/workflows/      # Cron otomatis anti-suspend Supabase Free Tier
├── docs/                   # PRD & panduan arsitektur
├── public/                 # Favicon & _redirects (SPA Cloudflare Pages)
├── reference/              # Tempat taruh gambar ide desain (aset di-ignore Git)
├── supabase/               # Skema SQL PostgreSQL, RLS, & RPC atomik
└── src/
    ├── components/         # Komponen UI reusable murni (tanpa query DB)
    │   ├── ui/             # Button, Input, NumericInput, Modal, CustomSelect, CustomDatePicker
    │   └── feedback/       # TextEmptyState, TextErrorState, PageSkeleton, InlineError
    ├── constants/          # Kunci query cache, opsi filter periode, label status
    ├── features/           # Modul bisnis terpisah (View, Form Modal, & Hook terpisah)
    │   ├── auth/           # LoginView, TurnstileField, useAuthSession
    │   ├── summary/        # SummaryCards, PeriodFilterBar, useSummaryStats
    │   ├── stock/          # StockTable, GasInModal, GasSaleModal, StockAdjustModal
    │   ├── customers/      # CustomerTable, CustomerFormModal, CustomerDetailModal, PayDebtModal
    │   └── cashflow/       # CashflowTable, ExpenseModal, useCashflow
    ├── hooks/              # Custom hooks global (useDebounce, useRealtimeSync)
    ├── lib/                # Inisialisasi tunggal Supabase client & TanStack QueryClient
    ├── services/           # Pemanggilan API/RPC Supabase murni (tanpa kode UI)
    └── utils/              # SSOT helpers: formatters.js, sanitize.js, validators.js, math.js
```

---

## 2. Daftar Path Alias (Sudah Aktif di `vite.config.js` & `jsconfig.json`)

Gunakan selalu alias berikut agar tidak ada import relatif panjang seperti `../../../utils/formatters`:

| Alias | Mengarah ke Folder | Kegunaan Utama |
| :--- | :--- | :--- |
| `@/*` | `src/*` | Root folder `src` (`@/App`) |
| `@components/*` | `src/components/*` | Komponen UI atomik, modal dasar, custom picker/select |
| `@features/*` | `src/features/*` | Modul fitur dasbor (auth, summary, stock, customers, cashflow) |
| `@hooks/*` | `src/hooks/*` | Hook reusable (`@hooks/useDebounce`, `@hooks/useRealtimeSync`) |
| `@services/*` | `src/services/*` | Fungsi query & RPC database (`@services/stockService`) |
| `@utils/*` | `src/utils/*` | Formatter uang/tanggal, sanitizer teks, kalkulasi bulat |
| `@constants/*` | `src/constants/*` | Query keys cache, konstanta batas validasi |
| `@lib/*` | `src/lib/*` | Instance `@lib/supabase` dan `@lib/queryClient` |

---

## 3. Spesifikasi SSOT Helpers & Sanitizer (`@utils/*`)

1. **`@utils/formatters.js`**
   - `formatRupiah(value)` -> Menghasilkan `"Rp. 20.000"` (atau `"-Rp. 5.000"` untuk selisih minus).
   - `formatRibuan(value)` -> Menghasilkan `"10.000"` untuk tampilan *live* saat mengetik di semua kolom angka.
   - `parseAngkaBulat(rawString)` -> Menghapus seluruh non-digit dan mengembalikan *integer* aman (`0` jika kosong).
   - `formatTanggalHumanis(isoString)` -> Menghasilkan `"Hari ini, 13:10"`, `"Kemarin, 16:40"`, atau `"30 Nov 2026, 09:15"`.

2. **`@utils/sanitize.js`**
   - `sanitizeTextLive(value)` -> Menghapus emoji, karakter kontrol, tag `< >`, dan mencegah spasi beruntun (`  ` -> ` `) saat mengetik.
   - `sanitizeTextFinal(value)` -> Menjalankan `sanitizeTextLive` ditambah `.trim()` sebelum validasi/kirim ke server.
   - `sanitizePhone(value)` -> Hanya menyisakan angka `0-9` (maksimal 15 digit).

3. **`@utils/math.js`**
   - Seluruh perkalian tagihan, pengurangan hutang, keuntugan, dan selisih kas dijalankan menggunakan bilangan bulat (`Math.trunc` + pengecekan `Number.isSafeInteger`) tanpa pecahan desimal.

---

## 4. Strategi Real-Time & Cache (`@lib/queryClient.js` + `@hooks/useRealtimeSync.js`)

- **Konfigurasi Default QueryClient:**
  - `staleTime: 60 * 1000` (data dianggap segar selama 1 menit agar pindah tab tidak memicu *loading* ulang).
  - `gcTime: 10 * 60 * 1000` (cache tidak terpakai dibersihkan setelah 10 menit).
  - `retry: 1` (gagal jaringan dicoba ulang 1 kali sebelum menampilkan *error state* yang jelas).
  - `refetchOnWindowFocus: false` & `refetchOnReconnect: true`.
- **Alur Mutasi + Real-Time:**
  1. Pengguna menekan simpan pada modal (misal *Catat Jual Gas*).
  2. RPC Supabase (`rpc_catat_penjualan_gas`) mengeksekusi perubahan stok, pesanan, hutang, dan kas dalam 1 transaksi terkunci (`FOR UPDATE`).
  3. Begitu sukses, cache lokal langsung di-*invalidate*, dan channel *Supabase Realtime* menyiarkan perubahan ke perangkat lain yang sedang membuka dasbor.

---

## 5. Langkah Setup Selanjutnya (Setelah Anda Memasang Tailwind v4.3)

1. Anda menjalankan instalasi **Tailwind CSS v4.3** sesuai preferensi Anda (`npm install tailwindcss @tailwindcss/vite`), menambahkan `tailwindcss()` ke array `plugins` di `vite.config.js` (biarkan blok `resolve.alias` tetap ada), dan menaruh `@import "tailwindcss";` di `src/index.css`.
2. Di `src/index.css`, definisikan font bawaan Tailwind v4 melalui blok `@theme`:
   ```css
   @import "tailwindcss";

   @theme {
     --font-sans: "Host Grotesk", sans-serif;
   }
   ```
3. Setelah Tailwind v4 siap, beritahu saya untuk langsung mulai membangun **Tahap 2 (Utilitas, Komponen Custom, & Dasbor Utama)**.

