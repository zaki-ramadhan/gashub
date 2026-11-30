const VARIANT_CLASSES = {
  primary: 'bg-zinc-900 text-white hover:bg-zinc-800 border border-zinc-900',
  secondary: 'bg-white text-zinc-900 hover:bg-zinc-50 border border-zinc-300',
  danger: 'bg-red-600 text-white hover:bg-red-700 border border-red-600',
  ghost: 'bg-transparent text-zinc-700 hover:bg-zinc-100 border border-transparent',
}

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-base',
  md: 'px-3.5 py-2 text-base',
}

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className = '',
  onClick,
  ...rest
}) {
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? 'Memproses...' : children}
    </button>
  )
}

