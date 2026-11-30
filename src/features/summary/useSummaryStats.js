import { useMemo } from 'react'
import { formatTanggalPendek } from '@utils/formatters'

export function useSummaryStats({
  inventory,
  orders = [],
  cashflow = [],
  customers = [],
  stockHistory = [],
  periodState,
}) {
  const uangMasuk = cashflow
    .filter((row) => row.direction === 'CASH_IN')
    .reduce((sum, row) => sum + Number(row.amount || 0), 0)

  const uangKeluar = cashflow
    .filter((row) => row.direction === 'CASH_OUT')
    .reduce((sum, row) => sum + Number(row.amount || 0), 0)

  const selisihUang = uangMasuk - uangKeluar
  const totalUntung = orders.reduce((sum, row) => sum + Number(row.profit || 0), 0)
  const totalHutang = customers.reduce((sum, row) => sum + Number(row.total_debt || 0), 0)
  const stokTersedia = Number(inventory?.filled_stock || 0)

  const isMultiDay =
    periodState.period === '7d' ||
    periodState.period === 'month' ||
    (periodState.period === 'custom' &&
      formatTanggalPendek(periodState.startDate) !== formatTanggalPendek(periodState.endDate))

  const series = useMemo(() => {
    if (!isMultiDay) return null

    const chronoStock = [...stockHistory].reverse().map((s) => Number(s.stock_after || 0))
    const chronoCash = [...cashflow].reverse()
    const chronoOrders = [...orders].reverse()

    const cashIn = chronoCash
      .filter((r) => r.direction === 'CASH_IN')
      .map((r) => Number(r.amount || 0))

    let runningNet = 0
    const net = chronoCash.map((r) => {
      const amt = Number(r.amount || 0)
      runningNet += r.direction === 'CASH_IN' ? amt : -amt
      return runningNet
    })

    const profit = chronoOrders.map((o) => Number(o.profit || 0))

    return {
      stock: chronoStock.length ? chronoStock : [stokTersedia, stokTersedia],
      cashIn,
      net,
      profit,
    }
  }, [isMultiDay, stockHistory, cashflow, orders, stokTersedia])

  return { uangMasuk, uangKeluar, selisihUang, totalUntung, totalHutang, stokTersedia, series }
}

