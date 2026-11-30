const STROKE_COLORS = {
  positive: '#059669',
  negative: '#dc2626',
  default: '#52525b',
}

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

export function Sparkline({ data = [], tone = 'default', className = '' }) {
  const safeValues = data.length >= 2 ? data : [data[0] ?? 0, data[0] ?? 0]
  const width = 96
  const height = 34
  const pad = 3

  const min = Math.min(...safeValues)
  const max = Math.max(...safeValues)
  const range = max - min

  const points = safeValues.map((val, idx) => ({
    x: (idx / (safeValues.length - 1)) * (width - pad * 2) + pad,
    y:
      range === 0
        ? height / 2
        : height - pad - ((val - min) / range) * (height - pad * 2),
  }))

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d={buildSmoothPath(points)}
        fill="none"
        stroke={STROKE_COLORS[tone] || STROKE_COLORS.default}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
