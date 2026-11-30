import { formatRibuan, parseAngkaBulat } from '@utils/formatters'

export function NumericInput({
  id,
  label,
  value,
  onChange,
  error = '',
  prefix = '',
  suffix = '',
  placeholder = '0',
  required = false,
  disabled = false,
  allowZero = true,
  className = '',
}) {
  const displayValue =
    value === '' || value === null || value === undefined
      ? ''
      : value === 0 && !allowZero
        ? ''
        : formatRibuan(value)

  const handleChange = (e) => {
    const raw = e.target.value
    if (raw.trim() === '') {
      onChange(0)
      return
    }
    const parsed = parseAngkaBulat(raw)
    onChange(parsed)
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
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
        {prefix && <span className="mr-1.5 text-base font-medium text-zinc-700 select-none">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className="w-full bg-transparent text-base text-zinc-900 placeholder:text-zinc-500 focus:outline-none disabled:text-zinc-600"
        />
        {suffix && <span className="ml-1.5 text-base text-zinc-700 select-none">{suffix}</span>}
      </div>
      {error && (
        <p role="alert" className="text-base text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

