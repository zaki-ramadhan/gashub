import { useMemo, useState } from 'react'
import { toIsoEndOfDay, toIsoStartOfDay } from '@utils/formatters'

export function usePeriodRange() {
  const [period, setPeriod] = useState('today')
  const [startDate, setStartDate] = useState(() => new Date())
  const [endDate, setEndDate] = useState(() => new Date())

  const { fromIso, toIso } = useMemo(() => {
    const now = new Date()
    if (period === 'today') {
      return { fromIso: toIsoStartOfDay(now), toIso: toIsoEndOfDay(now) }
    }
    if (period === '7d') {
      const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
      return { fromIso: toIsoStartOfDay(sevenDaysAgo), toIso: toIsoEndOfDay(now) }
    }
    if (period === 'month') {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      return { fromIso: toIsoStartOfDay(firstOfMonth), toIso: toIsoEndOfDay(now) }
    }
    const safeEnd = endDate < startDate ? startDate : endDate
    return { fromIso: toIsoStartOfDay(startDate), toIso: toIsoEndOfDay(safeEnd) }
  }, [period, startDate, endDate])

  return {
    period,
    setPeriod,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    fromIso,
    toIso,
  }
}

