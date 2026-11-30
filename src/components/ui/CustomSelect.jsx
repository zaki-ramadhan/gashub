import { useCallback, useRef, useState } from 'react'
import { useClickOutside } from '@hooks/useClickOutside'
import { useListboxNavigation } from '@hooks/useListboxNavigation'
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

  const selectedIndex = options.findIndex((opt) => opt.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined

  const close = useCallback(() => setOpen(false), [])
  useClickOutside(containerRef, open, close)

  const { activeIndex, setActiveIndex, itemRefs, handleKeyDown } = useListboxNavigation({
    itemCount: options.length,
    isOpen: open,
    onOpen: () => {
      setOpen(true)
      return selectedIndex >= 0 ? selectedIndex : options.length > 0 ? 0 : -1
    },
    onClose: close,
    onSelect: (idx) => {
      if (options[idx]) {
        onChange(options[idx].value)
        setOpen(false)
      }
    },
  })

  const toggleOpen = () => {
    if (open) {
      setOpen(false)
    } else {
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : options.length > 0 ? 0 : -1)
      setOpen(true)
    }
  }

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
        onKeyDown={(e) => !disabled && handleKeyDown(e, { allowSpace: true })}
        onClick={toggleOpen}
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
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-56 overflow-y-auto rounded-lg border border-zinc-300 bg-white py-1 shadow-md"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-base text-zinc-600">Belum ada pilihan.</p>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === value
              const isHighlighted = idx === activeIndex
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    itemRefs.current[idx] = el
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-base cursor-pointer ${
                    isHighlighted || isSelected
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
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
