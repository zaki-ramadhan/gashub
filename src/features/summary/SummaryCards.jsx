import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { CustomSelect } from '@components/ui/CustomSelect'
import { PERIOD_OPTIONS } from '@constants/gashub'
import { formatRibuan, formatRupiah } from '@utils/formatters'

function StatCard({ label, value, tone = 'default' }) {
  const valueColor =
    tone === 'positive'
      ? 'text-emerald-700'
      : tone === 'negative'
        ? 'text-red-700'
        : 'text-zinc-900'

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3">
      <p className="text-base text-zinc-700">{label}</p>
      <p className={`mt-1 text-lg font-medium ${valueColor}`}>{value}</p>
    </div>
  )
}

export function SummaryCards({
  inventory,
  orders = [],
  cashflow = [],
  customers = [],
  periodState,
}) {
  const uangMasuk = cashflow
    .filter((row) => row.arah === 'UANG_MASUK')
    .reduce((sum, row) => sum + Number(row.nominal || 0), 0)

  const uangKeluar = cashflow
    .filter((row) => row.arah === 'UANG_KELUAR')
    .reduce((sum, row) => sum + Number(row.nominal || 0), 0)

  const selisihUang = uangMasuk - uangKeluar

  const totalUntung = orders.reduce((sum, row) => sum + Number(row.keuntungan || 0), 0)

  const totalHutang = customers.reduce((sum, row) => sum + Number(row.total_hutang || 0), 0)

  const stokTersedia = Number(inventory?.stok_isi || 0)

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <CustomSelect
          id="filter-periode"
          label="Periode Laporan"
          value={periodState.period}
          onChange={periodState.setPeriod}
          options={PERIOD_OPTIONS}
          className="w-full sm:w-48"
        />
        {periodState.period === 'custom' && (
          <>
            <CustomDatePicker
              id="filter-dari"
              label="Dari Tanggal"
              value={periodState.startDate}
              onChange={periodState.setStartDate}
              className="w-full sm:w-44"
            />
            <CustomDatePicker
              id="filter-sampai"
              label="Sampai Tanggal"
              value={periodState.endDate}
              onChange={periodState.setEndDate}
              className="w-full sm:w-44"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="Sisa Stok Gas" value={`${formatRibuan(stokTersedia)} Tabung`} />
        <StatCard label="Uang Masuk" value={formatRupiah(uangMasuk)} tone="positive" />
        <StatCard label="Uang Keluar" value={formatRupiah(uangKeluar)} />
        <StatCard
          label="Selisih Uang (Masuk - Keluar)"
          value={formatRupiah(selisihUang)}
          tone={selisihUang < 0 ? 'negative' : 'positive'}
        />
        <StatCard label="Keuntungan Penjualan" value={formatRupiah(totalUntung)} />
        <StatCard
          label="Total Hutang Pelanggan"
          value={formatRupiah(totalHutang)}
          tone={totalHutang > 0 ? 'negative' : 'default'}
        />
      </div>
    </section>
  )
}

