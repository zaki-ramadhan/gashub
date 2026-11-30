export function toSafeInt(value, fallback = 0) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? value : Math.trunc(value) || fallback
  }
  const digits = String(value ?? '').replace(/[^\d-]/g, '')
  if (!digits || digits === '-') return fallback
  const parsed = Number.parseInt(digits, 10)
  return Number.isSafeInteger(parsed) ? parsed : fallback
}

export function multiplyInt(qty, unitPrice) {
  const q = Math.max(0, toSafeInt(qty, 0))
  const p = Math.max(0, toSafeInt(unitPrice, 0))
  return q * p
}

export function subtractInt(a, b) {
  return toSafeInt(a, 0) - toSafeInt(b, 0)
}

export function clampInt(value, min, max) {
  const num = toSafeInt(value, min)
  return Math.min(Math.max(num, min), max)
}

