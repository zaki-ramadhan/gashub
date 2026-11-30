const DEFAULT_TIMEOUT_MS = 15000

export function isOnline() {
  if (typeof navigator === 'undefined') return true
  return navigator.onLine !== false
}

export async function fetchWithTimeout(input, init = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  if (!isOnline()) {
    throw new Error('Koneksi internet terputus. Periksa internet Anda lalu coba lagi.')
  }

  const controller = new AbortController()
  const upstreamSignal = init?.signal

  if (upstreamSignal) {
    if (upstreamSignal.aborted) {
      controller.abort(upstreamSignal.reason)
    } else {
      upstreamSignal.addEventListener('abort', () => controller.abort(upstreamSignal.reason), { once: true })
    }
  }

  const timer = setTimeout(() => controller.abort(new Error('Request timeout')), timeoutMs)

  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } catch (err) {
    if (err?.name === 'AbortError' || err?.message === 'Request timeout') {
      throw new Error('Koneksi internet terlalu lambat atau terputus. Silakan coba lagi.')
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

