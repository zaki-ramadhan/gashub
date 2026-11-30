import { useEffect, useRef, useState } from 'react'
import { DAY_NAMES_SHORT_ID, MONTH_NAMES_ID } from '@constants/gashub'
import { AltArrowLeftIcon } from '@solar-icons/react/linear/alt-arrow-left'
import { AltArrowRightIcon } from '@solar-icons/react/linear/alt-arrow-right'
import { CalendarIcon } from '@solar-icons/react/linear/calendar'
import { formatTanggalPendek } from '@utils/formatters'

function getCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const totalDays = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < firstDay; i += 1) cells.push(null)
  for (let d = 1; d <= totalDays; d += 1) cells.push(new Date(year, month, d))
  return cells
}

export function CustomDatePicker({
  id,
  label,
  value,
  onChange,
  error = '',
  className = '',
}) {
  const initialDate = value instanceof Date && !Number.isNaN(value.getTime()) ? value : new Date()
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(initialDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth())
  const containerRef = useRef(null)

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

  const cells = getCalendarDays(viewYear, viewMonth)

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-base font-medium text-zinc-800">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-base text-zinc-900 cursor-pointer hover:border-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-200 ${
          error ? 'border-red-500' : 'border-zinc-300'
        }`}
      >
        <span>{formatTanggalPendek(value)}</span>
        <CalendarIcon size={16} className="shrink-0 text-zinc-600" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-72 rounded-lg border border-zinc-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="rounded-md p-1 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            >
              <AltArrowLeftIcon size={16} />
            </button>
            <span className="text-base font-medium text-zinc-900">
              {MONTH_NAMES_ID[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="rounded-md p-1 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            >
              <AltArrowRightIcon size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {DAY_NAMES_SHORT_ID.map((dayName) => (
              <span key={dayName} className="py-1 text-base text-zinc-600">
                {dayName}
              </span>
            ))}
            {cells.map((cellDate, idx) => {
              if (!cellDate) return <span key={`empty-${idx}`} />
              const isSelected =
                value instanceof Date &&
                cellDate.getFullYear() === value.getFullYear() &&
                cellDate.getMonth() === value.getMonth() &&
                cellDate.getDate() === value.getDate()

              return (
                <button
                  key={cellDate.toISOString()}
                  type="button"
                  onClick={() => {
                    onChange(cellDate)
                    setOpen(false)
                  }}
                  className={`rounded-md py-1.5 text-base cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 font-medium text-white'
                      : 'text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  {cellDate.getDate()}
                </button>
              )
            })}
          </div>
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

