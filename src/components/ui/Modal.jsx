import { useEffect } from 'react'
import { CloseIcon } from '@solar-icons/react/linear/close'

export function Modal({ isOpen, onClose, title, footer = null, children }) {
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-lg min-w-[340px] sm:min-w-[460px] min-h-[240px] max-h-[85vh] flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <div className="shrink-0 flex items-center justify-between border-b border-zinc-200 px-4 py-3">
          <h2 id="modal-title" className="text-base font-medium text-zinc-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        {footer && (
          <div className="shrink-0 flex items-center justify-end gap-2 border-t border-zinc-200 bg-white px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
