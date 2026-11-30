import { useMemo } from 'react'
import { StateMessage } from '@components/feedback/StateMessage'
import { formatRibuan, formatRupiah } from '@utils/formatters'

export function TopCustomersCard({ orders = [] }) {
  const topCustomers = useMemo(() => {
    const grouped = new Map()

    orders.forEach((order) => {
      if (!order.customer_id || order.payment_status === 'VOID') return
      const current = grouped.get(order.customer_id) || {
        id: order.customer_id,
        name: order.customers?.name || 'Pelanggan',
        totalQty: 0,
        totalSpent: 0,
      }
      current.totalQty += Number(order.quantity || 0)
      current.totalSpent += Number(order.total_amount || 0)
      grouped.set(order.customer_id, current)
    })

    return Array.from(grouped.values())
      .sort((a, b) => b.totalQty - a.totalQty || b.totalSpent - a.totalSpent)
      .slice(0, 5)
  }, [orders])

  return (
    <div className="min-h-[260px] rounded-lg border border-zinc-200 bg-white p-4 flex flex-col gap-3">
      <h3 className="text-base font-medium text-zinc-900">Pelanggan Paling Banyak Order</h3>

      {topCustomers.length === 0 ? (
        <StateMessage
          title="Belum Ada Order Pelanggan"
          subtitle="Daftar pelanggan terbanyak pada periode ini akan tampil otomatis."
        />
      ) : (
        <div className="divide-y divide-zinc-100">
          {topCustomers.map((cust, index) => (
            <div key={cust.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 shrink-0 text-base font-medium text-zinc-700">
                  {index + 1}.
                </span>
                <span className="truncate text-base font-medium text-zinc-900">
                  {cust.name}
                </span>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-base font-medium text-zinc-900">
                  {formatRibuan(cust.totalQty)} Tabung
                </p>
                <p className="text-base text-zinc-700">{formatRupiah(cust.totalSpent)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

