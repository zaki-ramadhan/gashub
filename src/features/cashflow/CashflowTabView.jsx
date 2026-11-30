import { useState } from 'react'
import { SectionSkeleton } from '@components/feedback/PageSkeleton'
import { StateMessage } from '@components/feedback/StateMessage'
import { useToast } from '@components/feedback/ToastContext'
import { Button } from '@components/ui/Button'
import { ConfirmModal } from '@components/ui/ConfirmModal'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { deleteOperationalExpense } from '@services/cashflowService'
import { formatRupiah, formatTanggalHumanis } from '@utils/formatters'

export function CashflowTabView({
  cashflow = [],
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onOpenExpense,
}) {
  const toast = useToast()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteOperationalExpense(deleteTarget.id)
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS })
      toast.success('Pengeluaran dihapus')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus pengeluaran.')
    } finally {
      setDeleting(false)
    }
  }

  if (isLoading) {
    return <SectionSkeleton rows={4} minHeightClass="min-h-[320px]" />
  }

  if (isError) {
    return (
      <StateMessage
        tone="error"
        title="Gagal Memuat Arus Uang"
        subtitle={errorMessage || 'Periksa koneksi internet Anda lalu coba lagi.'}
        actionLabel="Coba Lagi"
        onAction={onRetry}
      />
    )
  }

  return (
    <div className="min-h-[320px] rounded-lg border border-zinc-200 bg-white p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-medium text-zinc-900">Catatan Uang Masuk & Keluar</h3>
        <Button variant="secondary" size="sm" onClick={onOpenExpense}>
          Catat Uang Keluar Lain
        </Button>
      </div>

      {cashflow.length === 0 ? (
        <StateMessage
          title="Belum Ada Catatan Uang"
          subtitle="Uang dari penjualan, cicilan, belanja stok, dan pengeluaran lain akan tampil di sini."
        />
      ) : (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-left text-base">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="border-b border-zinc-200 text-zinc-700">
                <th className="py-2 pr-3 font-medium">Waktu</th>
                <th className="py-2 pr-3 font-medium">Jenis</th>
                <th className="py-2 pr-3 font-medium">Nominal</th>
                <th className="py-2 pr-3 font-medium">Keterangan</th>
                <th className="py-2 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {cashflow.map((row) => {
                const isIn = row.direction === 'CASH_IN'
                const canDelete = row.category === 'OPERATIONAL'
                return (
                  <tr key={row.id} className="text-zinc-900">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-700">
                      {formatTanggalHumanis(row.entry_date)}
                    </td>
                    <td className={`py-2.5 pr-3 whitespace-nowrap font-medium ${isIn ? 'text-emerald-700' : 'text-red-700'}`}>
                      {isIn ? 'Uang Masuk' : 'Uang Keluar'}
                    </td>
                    <td className={`py-2.5 pr-3 whitespace-nowrap font-medium ${isIn ? 'text-emerald-700' : 'text-red-700'}`}>
                      {isIn ? `+${formatRupiah(row.amount)}` : `-${formatRupiah(row.amount)}`}
                    </td>
                    <td className="py-2.5 pr-3 max-w-[240px] truncate text-zinc-700">
                      {row.notes || '-'}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      {canDelete && (
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row)}>
                          Hapus
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Pengeluaran"
        message={`Hapus catatan pengeluaran "${deleteTarget?.notes || ''}" sebesar ${formatRupiah(deleteTarget?.amount || 0)}?`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  )
}
