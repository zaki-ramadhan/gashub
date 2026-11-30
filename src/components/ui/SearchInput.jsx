import { CloseIcon } from '@solar-icons/react/linear/close'
import { MagnifierIcon } from '@solar-icons/react/linear/magnifier'
import { RefreshIcon } from '@solar-icons/react/linear/refresh'
import { sanitizeTextLive } from '@utils/sanitize'

export function SearchInput({
  value,
  onChange,
  placeholder = 'Cari...',
  loading = false,
  className = '',
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 focus-within:border-zinc-900 focus-within:ring-2 focus-within:ring-zinc-200 ${className}`}
    >
      <MagnifierIcon size={18} className="shrink-0 text-zinc-600" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(sanitizeTextLive(e.target.value))}
        placeholder={placeholder}
        maxLength={80}
        className="w-full bg-transparent text-base text-zinc-900 placeholder:text-zinc-500 focus:outline-none"
      />
      {loading && <RefreshIcon size={16} className="shrink-0 animate-spin text-zinc-600" />}
      {!loading && value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Bersihkan pencarian"
          className="rounded-md p-0.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  )
}

