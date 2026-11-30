const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

export function parseAngkaBulat(rawValue) {
  const cleaned = String(rawValue ?? '').replace(/\D/g, '')
  if (!cleaned) return 0
  const parsed = Number.parseInt(cleaned, 10)
  return Number.isSafeInteger(parsed) ? parsed : 0
}

export function formatRibuan(value) {
  const num = typeof value === 'number' ? Math.trunc(value) : parseAngkaBulat(value)
  if (Number.isNaN(num)) return '0'
  const isNegative = num < 0
  const formatted = Math.abs(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return isNegative ? `-${formatted}` : formatted
}

export function formatRupiah(value) {
  const num = typeof value === 'number' ? Math.trunc(value) : parseAngkaBulat(value)
  if (num < 0) {
    return `-Rp ${formatRibuan(Math.abs(num))}`
  }
  return `Rp ${formatRibuan(num)}`
}

export function formatTanggalHumanis(isoString) {
  if (!isoString) return '-'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '-'

  const now = new Date()
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((startToday - startTarget) / 86400000)

  const jam = String(date.getHours()).padStart(2, '0')
  const menit = String(date.getMinutes()).padStart(2, '0')

  if (diffDays === 0) return `Hari ini, ${jam}:${menit}`
  if (diffDays === 1) return `Kemarin, ${jam}:${menit}`

  const tgl = date.getDate()
  const bln = MONTH_SHORT_ID[date.getMonth()]
  const thn = date.getFullYear()
  return `${tgl} ${bln} ${thn}, ${jam}:${menit}`
}

export function formatTanggalPendek(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return 'Pilih tanggal'
  return `${dateObj.getDate()} ${MONTH_SHORT_ID[dateObj.getMonth()]} ${dateObj.getFullYear()}`
}

export function toIsoStartOfDay(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 0, 0, 0, 0)
  return d.toISOString()
}

export function toIsoEndOfDay(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 23, 59, 59, 999)
  return d.toISOString()
}

export function toTransactionIso(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) {
    return new Date().toISOString()
  }
  const now = new Date()
  const isToday =
    dateObj.getFullYear() === now.getFullYear() &&
    dateObj.getMonth() === now.getMonth() &&
    dateObj.getDate() === now.getDate()

  if (isToday) return now.toISOString()

  const localNoon = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 12, 0, 0, 0)
  return localNoon.toISOString()
}

