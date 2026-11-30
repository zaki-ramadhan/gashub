import { Button } from '@components/ui/Button'

export function StateMessage({
  title,
  subtitle,
  actionLabel = '',
  onAction,
  tone = 'neutral',
}) {
  const isError = tone === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex flex-1 flex-col items-center justify-center rounded-lg border px-4 py-6 text-center ${
        isError ? 'border-red-200 bg-red-50' : 'border-zinc-200 bg-zinc-50'
      }`}
    >
      <p className={`text-base font-medium ${isError ? 'text-red-800' : 'text-zinc-900'}`}>
        {title}
      </p>
      {subtitle && (
        <p className={`mt-1 text-base ${isError ? 'text-red-700' : 'text-zinc-600'}`}>
          {subtitle}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-3 flex justify-center">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  )
}

