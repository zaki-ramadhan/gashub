import { useMemo, useState } from 'react'
import { SectionSkeleton } from '@components/feedback/PageSkeleton'
import { StateMessage } from '@components/feedback/StateMessage'
import { useToast } from '@components/feedback/ToastContext'
import { Button } from '@components/ui/Button'
import { ConfirmModal } from '@components/ui/ConfirmModal'
import { SearchInput } from '@components/ui/SearchInput'
import { QUERY_KEYS } from '@constants/gashub'
import { CustomerDetailModal } from '@features/customers/CustomerDetailModal'
import { CustomerFormModal } from '@features/customers/CustomerFormModal'
import { TopCustomersCard } from '@features/customers/TopCustomersCard'
import { useDebounce } from '@hooks/useDebounce'
import { queryClient } from '@lib/queryClient'
import { softDeleteCustomer } from '@services/customerService'
import { UserPlusIcon } from '@solar-icons/react/linear/user-plus'
import { formatRupiah } from '@utils/formatters'

export function CustomerTabView({
  customers = [],
  orders = [],
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAddCustomer,
  onPayDebt,
}) {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [detailCustomer, setDetailCustomer] = useState(null)
  const [editCustomer, setEditCustomer] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const { debouncedValue, isDebouncing } = useDebounce(search, 300)

  const filtered = useMemo(() => {
    const keyword = debouncedValue.trim().toLowerCase()
    if (!keyword) return customers
    return customers.filter(
      (c) => c.name.toLowerCase().includes(keyword) || (c.phone && c.phone.includes(keyword)),
    )
  }, [customers, debouncedValue])

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await softDeleteCustomer(deleteTarget.id)
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN })
      toast.success('Pelanggan dihapus')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus pelanggan.')
    } finally {
      setDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <SectionSkeleton rows={3} minHeightClass="min-h-[260px]" />
        <SectionSkeleton rows={4} minHeightClass="min-h-[320px]" showToolbar />
      </div>
    )
  }

  if (isError) {
    return (
      <StateMessage
        tone="error"
        title="Gagal Memuat Pelanggan"
        subtitle={errorMessage || 'Periksa koneksi internet Anda lalu coba lagi.'}
        actionLabel="Coba Lagi"
        onAction={onRetry}
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <TopCustomersCard orders={orders} />

      <div className="min-h-[320px] rounded-lg border border-zinc-200 bg-white p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama atau nomor HP..."
            loading={isDebouncing}
            className="w-full sm:w-72"
          />
          <Button onClick={onAddCustomer}>
            <UserPlusIcon size={18} />
            Tambah Pelanggan
          </Button>
        </div>

        {filtered.length === 0 ? (
          <StateMessage
            title={search ? 'Pelanggan Tidak Ditemukan' : 'Belum Ada Pelanggan'}
            subtitle={
              search
                ? 'Coba ketik nama lain atau bersihkan pencarian.'
                : 'Tambahkan pelanggan tetap agar mudah mencatat hutang dan riwayat pesanan.'
            }
          />
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left text-base">
              <thead className="sticky top-0 z-10 bg-white">
                <tr className="border-b border-zinc-200 text-zinc-700">
                  <th className="py-2 pr-3 font-medium">Nama Pelanggan</th>
                  <th className="py-2 pr-3 font-medium">Nomor HP</th>
                  <th className="py-2 pr-3 font-medium">Total Hutang</th>
                  <th className="py-2 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((cust) => (
                  <tr key={cust.id} className="text-zinc-900">
                    <td className="py-2.5 pr-3 max-w-[180px] truncate font-medium">{cust.name}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-700">{cust.phone || '-'}</td>
                    <td
                      className={`py-2.5 pr-3 whitespace-nowrap font-medium ${
                        cust.total_debt > 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {cust.total_debt > 0 ? formatRupiah(cust.total_debt) : 'Lunas'}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="secondary" size="sm" onClick={() => setDetailCustomer(cust)}>
                          Riwayat
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setEditCustomer(cust)}>
                          Ubah
                        </Button>
                        {cust.total_debt > 0 ? (
                          <Button size="sm" onClick={() => onPayDebt(cust.id)}>
                            Bayar
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(cust)}>
                            Hapus
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <CustomerDetailModal customer={detailCustomer} onClose={() => setDetailCustomer(null)} />
        <CustomerFormModal
          isOpen={Boolean(editCustomer)}
          customer={editCustomer}
          onClose={() => setEditCustomer(null)}
        />
        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
          title="Hapus Pelanggan"
          message={`Hapus pelanggan "${deleteTarget?.name || ''}" dari daftar? Riwayat penjualan lamanya tetap tersimpan.`}
          confirmLabel="Ya, Hapus"
          loading={deleting}
        />
      </div>
    </div>
  )
}
