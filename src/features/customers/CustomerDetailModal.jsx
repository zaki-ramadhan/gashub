import { StateMessage } from '@components/feedback/StateMessage'
import { Button } from '@components/ui/Button'
import { Modal } from '@components/ui/Modal'
import { PAYMENT_STATUS_LABELS, QUERY_KEYS } from '@constants/gashub'
import { fetchCustomerDetail } from '@services/customerService'
import { useQuery } from '@tanstack/react-query'
import { formatRibuan, formatRupiah, formatTanggalHumanis } from '@utils/formatters'

export function CustomerDetailModal({ customer, onClose }) {
  const isOpen = Boolean(customer)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [...QUERY_KEYS.PELANGGAN, 'detail', customer?.id],
    queryFn: () => fetchCustomerDetail(customer.id),
    enabled: isOpen,
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={customer ? `Riwayat: ${customer.name}` : 'Riwayat Pelanggan'}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      {!customer ? null : (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-base text-zinc-700">Total Hutang Aktif</span>
              <span className={`text-base font-medium ${customer.total_debt > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                {formatRupiah(customer.total_debt)}
              </span>
            </div>
            {customer.phone && <p className="text-base text-zinc-700">HP: {customer.phone}</p>}
            {customer.notes && <p className="text-base text-zinc-700">Catatan: {customer.notes}</p>}
          </div>

          {isLoading ? (
            <p className="text-base text-zinc-700">Memuat riwayat order dan cicilan...</p>
          ) : isError ? (
            <StateMessage
              tone="error"
              title="Gagal Memuat Riwayat"
              subtitle={error?.message}
              actionLabel="Coba Lagi"
              onAction={refetch}
            />
          ) : (
            <>
              <div>
                <h4 className="mb-2 text-base font-medium text-zinc-900">Riwayat Pembelian Gas</h4>
                {data.orders.length === 0 ? (
                  <StateMessage title="Belum Ada Order" subtitle="Pelanggan ini belum pernah tercatat membeli gas." />
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.orders.map((order) => (
                      <div key={order.id} className="rounded-lg border border-zinc-200 p-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-base font-medium text-zinc-900">
                            {formatRibuan(order.quantity)} Tabung ({formatRupiah(order.total_amount)})
                          </p>
                          <p className="text-base text-zinc-700">{formatTanggalHumanis(order.transaction_date)}</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-base font-medium ${order.remaining_debt > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                            {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
                          </p>
                          {order.remaining_debt > 0 && (
                            <p className="text-base text-red-700">Sisa {formatRupiah(order.remaining_debt)}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2 text-base font-medium text-zinc-900">Riwayat Cicilan Masuk</h4>
                {data.payments.length === 0 ? (
                  <StateMessage title="Belum Ada Pembayaran Cicilan" subtitle="Catatan cicilan yang masuk akan muncul di sini." />
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.payments.map((pay) => (
                      <div key={pay.id} className="rounded-lg border border-zinc-200 p-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-base font-medium text-emerald-700">+{formatRupiah(pay.amount_paid)}</p>
                          <p className="text-base text-zinc-700">{formatTanggalHumanis(pay.payment_date)}</p>
                        </div>
                        <p className="text-base text-zinc-700">Sisa {formatRupiah(pay.remaining_debt_after)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

