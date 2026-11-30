import { useEffect, useRef, useState } from 'react'
import { AltArrowDownIcon } from '@solar-icons/react/linear/alt-arrow-down'

export function CustomSelect({
  id,
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Pilih salah satu',
  error = '',
  required = false,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const selected = options.find((opt) => opt.value === value)

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-base font-medium text-zinc-800">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-base transition-colors cursor-pointer disabled:bg-zinc-100 disabled:cursor-not-allowed ${
          error
            ? 'border-red-500 focus:ring-2 focus:ring-red-200'
            : 'border-zinc-300 hover:border-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-200'
        }`}
      >
        <span className={`truncate ${selected ? 'text-zinc-900' : 'text-zinc-500'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <AltArrowDownIcon
          size={16}
          className={`shrink-0 text-zinc-600 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-zinc-200 bg-white py-1"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-base text-zinc-600">Belum ada pilihan.</p>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-base cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-100 font-medium text-zinc-900'
                      : 'text-zinc-800 hover:bg-zinc-50'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.hint && <span className="ml-2 shrink-0 text-base text-zinc-600">{opt.hint}</span>}
                </button>
              )
            })
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-base text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

