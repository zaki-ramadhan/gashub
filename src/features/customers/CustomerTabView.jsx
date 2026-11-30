import { useMemo, useState } from 'react'
import { StateMessage } from '@components/feedback/StateMessage'
import { Button } from '@components/ui/Button'
import { SearchInput } from '@components/ui/SearchInput'
import { CustomerDetailModal } from '@features/customers/CustomerDetailModal'
import { useDebounce } from '@hooks/useDebounce'
import { UserPlusIcon } from '@solar-icons/react/linear/user-plus'
import { formatRupiah } from '@utils/formatters'

export function CustomerTabView({
  customers = [],
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAddCustomer,
  onPayDebt,
}) {
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const { debouncedValue, isDebouncing } = useDebounce(search, 300)

  const filtered = useMemo(() => {
    const keyword = debouncedValue.trim().toLowerCase()
    if (!keyword) return customers
    return customers.filter(
      (c) =>
        c.nama.toLowerCase().includes(keyword) ||
        (c.no_hp && c.no_hp.includes(keyword)),
    )
  }, [customers, debouncedValue])

  if (isLoading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <p className="text-base text-zinc-700">Memuat daftar pelanggan dan hutang...</p>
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
    <div className="rounded-lg border border-zinc-200 bg-white p-4 flex flex-col gap-3">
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
        <div className="overflow-x-auto">
          <table className="w-full text-left text-base">
            <thead>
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
                  <td className="py-2.5 pr-3 max-w-[200px] truncate font-medium">{cust.nama}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-700">{cust.no_hp || '-'}</td>
                  <td
                    className={`py-2.5 pr-3 whitespace-nowrap font-medium ${
                      cust.total_hutang > 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {cust.total_hutang > 0 ? formatRupiah(cust.total_hutang) : 'Lunas'}
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setSelectedCustomer(cust)}>
                        Riwayat
                      </Button>
                      {cust.total_hutang > 0 && (
                        <Button size="sm" onClick={onPayDebt}>
                          Bayar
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

      <CustomerDetailModal
        customer={selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
      />
    </div>
  )
}

