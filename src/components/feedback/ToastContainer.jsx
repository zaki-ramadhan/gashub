import { useEffect, useState } from 'react'
import { CloseIcon } from '@solar-icons/react/linear/close'

const TONE_CLASSES = {
  success: 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white',
  error: 'bg-gradient-to-r from-red-600 to-red-700 text-white',
  warn: 'bg-gradient-to-r from-amber-500 to-amber-600 text-white',
  info: 'bg-gradient-to-r from-sky-600 to-sky-700 text-white',
}

function ToastItem({ item, onDismiss }) {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const isVisible = entered && !item.leaving

  return (
    <div
      role={item.tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-2 rounded-lg px-3.5 py-2.5 text-base transition-all duration-200 ${
        TONE_CLASSES[item.tone] || TONE_CLASSES.info
      } ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}
    >
      <p className="font-medium leading-snug">{item.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Tutup notifikasi"
        className="shrink-0 rounded-md p-1 opacity-75 hover:opacity-100 cursor-pointer"
      >
        <CloseIcon size={16} />
      </button>
    </div>
  )
}

export function ToastContainer({ toasts, onDismiss }) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((item) => (
        <div key={item.id} className="pointer-events-auto">
          <ToastItem item={item} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  )
}

