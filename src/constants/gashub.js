export const QUERY_KEYS = {
  INVENTORI: ['inventori'],
  STOK_RIWAYAT: ['stok_riwayat'],
  PESANAN: ['pesanan'],
  PELANGGAN: ['pelanggan'],
  ARUS_KAS: ['arus_kas'],
  RINGKASAN: ['ringkasan'],
}

export const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hari Ini' },
  { value: '7d', label: '7 Hari Terakhir' },
  { value: 'month', label: 'Bulan Ini' },
  { value: 'custom', label: 'Pilih Tanggal' },
]

export const PAYMENT_STATUS_LABELS = {
  LUNAS: 'Lunas',
  CICIL: 'Cicil',
  BELUM_BAYAR: 'Belum Bayar',
}

export const STOCK_TYPE_LABELS = {
  MASUK: 'Gas Masuk',
  KELUAR: 'Gas Keluar',
  KOREKSI_TAMBAH: 'Tambah Koreksi',
  KOREKSI_KURANG: 'Kurang Koreksi',
}

export const CACHE_TIMING = {
  STALE_MS: 60 * 1000,
  GC_MS: 10 * 60 * 1000,
}

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export const DAY_NAMES_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

