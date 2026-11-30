import { sanitizeTextFinal } from '@utils/sanitize'

export function validatePositiveInt(value, label, max = 1000000) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    return `${label} harus lebih dari 0.`
  }
  if (value > max) {
    return `${label} terlalu besar.`
  }
  return ''
}

export function validateNonNegativeInt(value, label, max = 1000000000) {
  if (!Number.isSafeInteger(value) || value < 0) {
    return `${label} tidak boleh kurang dari 0.`
  }
  if (value > max) {
    return `${label} terlalu besar.`
  }
  return ''
}

export function validateRequiredText(value, label, minLen = 2, maxLen = 80) {
  const clean = sanitizeTextFinal(value)
  if (!clean) {
    return `${label} wajib diisi.`
  }
  if (clean.length < minLen) {
    return `${label} minimal ${minLen} huruf.`
  }
  if (clean.length > maxLen) {
    return `${label} maksimal ${maxLen} huruf.`
  }
  return ''
}

export function validateOptionalPhone(value) {
  if (!value) return ''
  if (value.length < 8 || value.length > 15) {
    return 'Nomor HP harus antara 8 sampai 15 angka.'
  }
  return ''
}

export function validateOptionalText(value, label, maxLen = 200) {
  const clean = sanitizeTextFinal(value)
  if (!clean) return ''
  if (clean.length > maxLen) {
    return `${label} maksimal ${maxLen} huruf.`
  }
  return ''
}

export function validatePastOrTodayDate(dateObj, label = 'Tanggal') {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) {
    return `${label} tidak valid.`
  }
  const now = new Date()
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
  if (dateObj > endOfToday) {
    return `${label} tidak boleh melebihi hari ini.`
  }
  return ''
}

export function validateEmail(value) {
  const clean = String(value ?? '').trim()
  if (!clean) return 'Email wajib diisi.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return 'Format email tidak valid.'
  }
  return ''
}

