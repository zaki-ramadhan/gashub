const STROKE_COLORS = {
  positive: '#059669',
  negative: '#dc2626',
  default: '#52525b',
}

export function Sparkline({ data = [], tone = 'default', className = '' }) {
  const safeValues = data.length >= 2 ? data : [data[0] ?? 0, data[0] ?? 0]
  const width = 96
  const height = 32
  const pad = 2

  const min = Math.min(...safeValues)
  const max = Math.max(...safeValues)
  const range = max - min

  const points = safeValues
    .map((val, idx) => {
      const x = (idx / (safeValues.length - 1)) * (width - pad * 2) + pad
      const y =
        range === 0
          ? height / 2
          : height - pad - ((val - min) / range) * (height - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <polyline
        fill="none"
        stroke={STROKE_COLORS[tone] || STROKE_COLORS.default}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  )
}

