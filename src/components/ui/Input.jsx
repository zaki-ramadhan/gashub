import { sanitizeTextFinal, sanitizeTextLive } from '@utils/sanitize'

export function Input({
  id,
  label,
  value,
  onChange,
  onBlur,
  error = '',
  placeholder = '',
  type = 'text',
  required = false,
  disabled = false,
  maxLength = 120,
  autoComplete = 'off',
  className = '',
}) {
  const handleChange = (e) => {
    const nextVal = type === 'password' ? e.target.value : sanitizeTextLive(e.target.value)
    onChange(nextVal)
  }

  const handleBlur = (e) => {
    if (type !== 'password') {
      const cleaned = sanitizeTextFinal(e.target.value)
      if (cleaned !== value) {
        onChange(cleaned)
      }
    }
    if (onBlur) onBlur(e)
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-base font-medium text-zinc-800">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border px-3 py-2 text-base text-zinc-900 bg-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 transition-colors disabled:bg-zinc-100 disabled:text-zinc-600 ${
          error
            ? 'border-red-500 focus:ring-red-200'
            : 'border-zinc-300 focus:border-zinc-900 focus:ring-zinc-200'
        }`}
      />
      {error && (
        <p role="alert" className="text-base text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

