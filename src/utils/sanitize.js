const EMOJI_REGEX = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/g
const UNSAFE_TEXT_REGEX = /[<>`\\{}]/g

export function sanitizeTextLive(value) {
  return String(value ?? '')
    .replace(EMOJI_REGEX, '')
    .replace(CONTROL_CHAR_REGEX, '')
    .replace(UNSAFE_TEXT_REGEX, '')
    .replace(/ {2,}/g, ' ')
    .replace(/^\s+/, '')
}

export function sanitizeTextFinal(value) {
  return sanitizeTextLive(value).trim()
}

export function sanitizePhone(value) {
  return String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, 15)
}

export function sanitizeEmail(value) {
  return String(value ?? '')
    .replace(EMOJI_REGEX, '')
    .replace(/\s+/g, '')
    .toLowerCase()
    .slice(0, 100)
}

