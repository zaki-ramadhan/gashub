import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { ToastContainer } from '@components/feedback/ToastContainer'

const ToastContext = createContext(null)

const EXIT_ANIMATION_MS = 220
const DEFAULT_DURATION_MS = 3500
const MAX_VISIBLE_TOASTS = 5

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const removeNow = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
  }, [])

  const dismiss = useCallback(
    (id) => {
      setToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, leaving: true } : item)),
      )
      const existing = timersRef.current.get(id)
      if (existing) clearTimeout(existing)

      const exitTimer = setTimeout(() => {
        removeNow(id)
      }, EXIT_ANIMATION_MS)
      timersRef.current.set(id, exitTimer)
    },
    [removeNow],
  )

  const pushToast = useCallback(
    (message, tone = 'success', duration = DEFAULT_DURATION_MS) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => {
        const next = [...prev, { id, message, tone, leaving: false }]
        return next.slice(-MAX_VISIBLE_TOASTS)
      })

      if (duration > 0) {
        const autoTimer = setTimeout(() => {
          dismiss(id)
        }, duration)
        timersRef.current.set(id, autoTimer)
      }

      return id
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (msg, duration) => pushToast(msg, 'success', duration),
      error: (msg, duration) => pushToast(msg, 'error', duration),
      warn: (msg, duration) => pushToast(msg, 'warn', duration),
      info: (msg, duration) => pushToast(msg, 'info', duration),
      dismiss,
    }),
    [pushToast, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast harus dipakai di dalam ToastProvider.')
  }
  return ctx
}

