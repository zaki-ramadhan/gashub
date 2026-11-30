import { SectionSkeleton } from '@components/feedback/PageSkeleton'
import { StateMessage } from '@components/feedback/StateMessage'
import { Button } from '@components/ui/Button'
import { PAYMENT_STATUS_LABELS, STOCK_TYPE_LABELS } from '@constants/gashub'
import { formatRibuan, formatRupiah, formatTanggalHumanis } from '@utils/formatters'

export function StockTabView({
  orders = [],
  stockHistory = [],
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onOpenAdjust,
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <SectionSkeleton rows={4} minHeightClass="min-h-[300px]" />
        <SectionSkeleton rows={3} minHeightClass="min-h-[300px]" />
      </div>
    )
  }

  if (isError) {
    return (
      <StateMessage
        tone="error"
        title="Gagal Memuat Data Gas"
        subtitle={errorMessage || 'Periksa koneksi internet Anda lalu coba lagi.'}
        actionLabel="Coba Lagi"
        onAction={onRetry}
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="min-h-[300px] flex flex-col rounded-lg border border-zinc-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-medium text-zinc-900">Riwayat Penjualan Gas</h3>
        </div>

        {orders.length === 0 ? (
          <StateMessage
            title="Belum Ada Penjualan"
            subtitle="Catat penjualan pertama dengan menekan tombol Jual Gas di atas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-700">
                  <th className="py-2 pr-3 font-medium">Waktu</th>
                  <th className="py-2 pr-3 font-medium">Pembeli</th>
                  <th className="py-2 pr-3 font-medium">Jumlah</th>
                  <th className="py-2 pr-3 font-medium">Total</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Sisa Hutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((order) => {
                  const buyerName = order.customers?.name || order.walk_in_name || 'Pembeli Umum'
                  const statusText = PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status
                  const statusTone =
                    order.payment_status === 'PAID' ? 'text-emerald-700' : 'text-red-700'

                  return (
                    <tr key={order.id} className="text-zinc-900">
                      <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-700">
                        {formatTanggalHumanis(order.transaction_date)}
                      </td>
                      <td className="py-2.5 pr-3 max-w-[180px] truncate">{buyerName}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {formatRibuan(order.quantity)} Tabung
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {formatRupiah(order.total_amount)}
                      </td>
                      <td className={`py-2.5 pr-3 whitespace-nowrap font-medium ${statusTone}`}>
                        {statusText}
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        {order.remaining_debt > 0 ? formatRupiah(order.remaining_debt) : '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="min-h-[300px] flex flex-col rounded-lg border border-zinc-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-medium text-zinc-900">Catatan Keluar Masuk Tabung</h3>
          <Button variant="secondary" size="sm" onClick={onOpenAdjust}>
            Sesuaikan Stok
          </Button>
        </div>

        {stockHistory.length === 0 ? (
          <StateMessage
            title="Belum Ada Pergerakan Stok"
            subtitle="Riwayat gas masuk dan keluar akan tampil otomatis di sini."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-700">
                  <th className="py-2 pr-3 font-medium">Waktu</th>
                  <th className="py-2 pr-3 font-medium">Jenis</th>
                  <th className="py-2 pr-3 font-medium">Jumlah</th>
                  <th className="py-2 pr-3 font-medium">Stok Setelah</th>
                  <th className="py-2 font-medium">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {stockHistory.map((item) => (
                  <tr key={item.id} className="text-zinc-900">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-700">
                      {formatTanggalHumanis(item.created_at)}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap font-medium">
                      {STOCK_TYPE_LABELS[item.type] || item.type}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {formatRibuan(item.quantity)} Tabung
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {formatRibuan(item.stock_after)} Tabung
                    </td>
                    <td className="py-2.5 max-w-[240px] truncate text-zinc-700">
                      {item.notes || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

