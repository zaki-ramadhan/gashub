import { useCallback, useMemo, useRef, useState } from 'react'
import { useClickOutside } from '@hooks/useClickOutside'
import { useDebounce } from '@hooks/useDebounce'
import { useListboxNavigation } from '@hooks/useListboxNavigation'
import { AltArrowDownIcon } from '@solar-icons/react/linear/alt-arrow-down'
import { RefreshIcon } from '@solar-icons/react/linear/refresh'
import { sanitizeTextFinal, sanitizeTextLive } from '@utils/sanitize'

export function CreatableSelect({
  id,
  label,
  selectedId,
  textValue,
  onChange,
  options = [],
  error = '',
  required = false,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [showAllByArrow, setShowAllByArrow] = useState(false)
  const containerRef = useRef(null)
  const { debouncedValue, isDebouncing } = useDebounce(textValue, 150)

  const cleanInput = sanitizeTextFinal(textValue)
  const cleanDebounced = sanitizeTextFinal(debouncedValue).toLowerCase()

  const filtered = useMemo(() => {
    if (!cleanDebounced) return options
    return options.filter((opt) => opt.label.toLowerCase().includes(cleanDebounced))
  }, [options, cleanDebounced])

  const hasExactMatch = options.some(
    (opt) => opt.label.toLowerCase() === cleanInput.toLowerCase(),
  )

  const selectableItems = useMemo(() => {
    const list = filtered.map((opt) => ({ type: 'option', ...opt }))
    if (cleanInput.length >= 2 && !hasExactMatch) {
      list.push({ type: 'create', value: '', label: cleanInput })
    }
    return list
  }, [filtered, cleanInput, hasExactMatch])

  const shouldShowPopover = open && (cleanInput.length > 0 || showAllByArrow)

  const closeAll = useCallback(() => {
    setOpen(false)
    setShowAllByArrow(false)
  }, [])

  useClickOutside(containerRef, open, closeAll)

  const selectItem = (item) => {
    onChange({
      selectedId: item.type === 'option' ? item.value : '',
      textValue: item.label,
    })
    closeAll()
    setActiveIndex(-1)
  }

  const { activeIndex, setActiveIndex, itemRefs, handleKeyDown } = useListboxNavigation({
    itemCount: selectableItems.length,
    isOpen: shouldShowPopover,
    onOpen: (fromEnd) => {
      setShowAllByArrow(true)
      setOpen(true)
      if (selectableItems.length === 0) return -1
      return fromEnd ? selectableItems.length - 1 : 0
    },
    onClose: closeAll,
    onSelect: (idx) => {
      if (selectableItems[idx]) selectItem(selectableItems[idx])
    },
  })

  const handleTextChange = (e) => {
    const nextText = sanitizeTextLive(e.target.value)
    const exact = options.find(
      (opt) => opt.label.toLowerCase() === sanitizeTextFinal(nextText).toLowerCase(),
    )
    onChange({ selectedId: exact ? exact.value : '', textValue: nextText })
    setShowAllByArrow(false)
    setActiveIndex(-1)
    setOpen(sanitizeTextFinal(nextText).length > 0)
  }

  const handleBlur = () => {
    const cleaned = sanitizeTextFinal(textValue)
    if (cleaned !== textValue) {
      const exact = options.find((opt) => opt.label.toLowerCase() === cleaned.toLowerCase())
      onChange({ selectedId: exact ? exact.value : selectedId, textValue: cleaned })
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
      <div
        className={`flex items-center rounded-lg border bg-white px-3 py-2 focus-within:ring-2 transition-colors ${
          disabled ? 'bg-zinc-100' : ''
        } ${
          error
            ? 'border-red-500 focus-within:ring-red-200'
            : 'border-zinc-300 focus-within:border-zinc-900 focus-within:ring-zinc-200'
        }`}
      >
        <input
          id={id}
          type="text"
          value={textValue}
          onChange={handleTextChange}
          onKeyDown={(e) => !disabled && handleKeyDown(e)}
          onFocus={() => cleanInput.length > 0 && setOpen(true)}
          onBlur={handleBlur}
          disabled={disabled}
          maxLength={80}
          autoComplete="off"
          aria-expanded={shouldShowPopover}
          aria-invalid={Boolean(error)}
          className="w-full bg-transparent text-base text-zinc-900 focus:outline-none disabled:text-zinc-600"
        />
        {isDebouncing && cleanInput.length > 0 && (
          <RefreshIcon size={16} className="ml-2 shrink-0 animate-spin text-zinc-600" />
        )}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Buka daftar pelanggan"
          onClick={() => {
            if (shouldShowPopover) {
              closeAll()
              setActiveIndex(-1)
            } else {
              setShowAllByArrow(true)
              setOpen(true)
              setActiveIndex(selectableItems.length > 0 ? 0 : -1)
            }
          }}
          className="ml-2 shrink-0 text-zinc-600 cursor-pointer"
        >
          <AltArrowDownIcon
            size={16}
            className={`transition-transform ${shouldShowPopover ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {shouldShowPopover && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-52 overflow-y-auto rounded-lg border border-zinc-300 bg-white py-1 shadow-md"
        >
          {selectableItems.map((item, idx) => {
            const isHighlighted = idx === activeIndex
            const isCreate = item.type === 'create'
            const isSelected = !isCreate && item.value === selectedId
            return (
              <button
                key={isCreate ? '__create__' : item.value}
                ref={(el) => {
                  itemRefs.current[idx] = el
                }}
                type="button"
                role={isCreate ? undefined : 'option'}
                aria-selected={isCreate ? undefined : isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectItem(item)}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-base cursor-pointer ${
                  isCreate ? 'border-t border-zinc-100 font-medium text-zinc-900' : 'text-zinc-800'
                } ${isHighlighted || isSelected ? 'bg-zinc-100 font-medium text-zinc-900' : 'hover:bg-zinc-50'}`}
              >
                <span className="truncate">
                  {isCreate ? `+ Tambah pelanggan baru: "${item.label}"` : item.label}
                </span>
                {!isCreate && item.hint && (
                  <span className="ml-2 shrink-0 text-base text-zinc-600">{item.hint}</span>
                )}
              </button>
            )
          })}
          {selectableItems.length === 0 && (
            <p className="px-3 py-2 text-base text-zinc-600">Belum ada pelanggan terdaftar.</p>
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
