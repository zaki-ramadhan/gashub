const KNOWN_SAFE_PREFIXES = [
  'Stok gas tidak cukup',
  'Nominal bayar',
  'Pilih nama pelanggan',
  'Nama pelanggan wajib',
  'Jumlah tabung',
  'Harga ',
  'Data pesanan tidak ditemukan',
  'Data pelanggan tidak ditemukan',
  'Pelanggan ini tidak memiliki hutang',
  'Penjualan ini sudah dibatalkan',
  'Pelanggan masih memiliki hutang',
  'Pesanan ini sudah lunas',
  'Nominal pembayaran',
  'Jumlah koreksi',
  'Alasan koreksi',
  'Jumlah pengurangan',
  'Jenis koreksi',
  'Akun Google ini tidak terdaftar',
  'Riwayat stok bersifat permanen',
]

export function toFriendlyErrorMessage(err, fallback = 'Terjadi gangguan. Silakan coba lagi.') {
  const raw = typeof err === 'string' ? err : err?.message || ''
  const trimmed = raw.trim()

  if (!trimmed) return fallback

  if (KNOWN_SAFE_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return trimmed
  }

  const lower = trimmed.toLowerCase()

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('abort') ||
    lower.includes('offline') ||
    lower.includes('terputus') ||
    lower.includes('terlalu lambat')
  ) {
    return 'Koneksi internet terputus atau terlalu lambat. Periksa internet Anda lalu coba lagi.'
  }

  if (lower.includes('jwt') || lower.includes('session') || lower.includes('expired')) {
    return 'Sesi masuk sudah berakhir. Silakan keluar lalu masuk kembali.'
  }

  if (lower.includes('permission denied') || lower.includes('row-level security')) {
    return 'Akun Anda tidak memiliki izin untuk membuka atau mengubah data ini.'
  }

  if (lower.includes('duplicate key')) {
    return 'Data yang sama sudah tercatat sebelumnya.'
  }

  return fallback
}

