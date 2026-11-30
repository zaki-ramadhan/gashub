import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Sparkline } from '@components/ui/Sparkline'
import { PERIOD_OPTIONS } from '@constants/gashub'
import { useSummaryStats } from '@features/summary/useSummaryStats'
import { formatRibuan, formatRupiah } from '@utils/formatters'

function StatCard({ label, value, tone = 'default', series = null }) {
  const valueColor =
    tone === 'positive'
      ? 'text-emerald-700'
      : tone === 'negative'
        ? 'text-red-700'
        : 'text-zinc-900'

  return (
    <div className="min-h-[124px] flex flex-col justify-between rounded-lg border border-zinc-200 bg-white p-4">
      <p className="text-base text-zinc-700">{label}</p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className={`text-lg font-medium ${valueColor}`}>{value}</p>
        {series && <Sparkline data={series} tone={tone} />}
      </div>
    </div>
  )
}

export function SummaryCards({
  inventory,
  orders = [],
  cashflow = [],
  customers = [],
  stockHistory = [],
  periodState,
}) {
  const stats = useSummaryStats({
    inventory,
    orders,
    cashflow,
    customers,
    stockHistory,
    periodState,
  })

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
              error={
                periodState.endDate < periodState.startDate
                  ? 'Tanggal akhir tidak boleh sebelum tanggal mulai.'
                  : ''
              }
              className="w-full sm:w-44"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard
          label="Sisa Stok Gas"
          value={`${formatRibuan(stats.stokTersedia)} Tabung`}
          series={stats.series?.stock}
        />
        <StatCard
          label="Uang Masuk"
          value={formatRupiah(stats.uangMasuk)}
          tone="positive"
          series={stats.series?.cashIn}
        />
        <StatCard label="Uang Keluar" value={formatRupiah(stats.uangKeluar)} />
        <StatCard
          label="Selisih Uang (Masuk - Keluar)"
          value={formatRupiah(stats.selisihUang)}
          tone={stats.selisihUang < 0 ? 'negative' : 'positive'}
          series={stats.series?.net}
        />
        <StatCard
          label="Keuntungan Penjualan"
          value={formatRupiah(stats.totalUntung)}
          series={stats.series?.profit}
        />
        <StatCard
          label="Total Hutang Pelanggan"
          value={formatRupiah(stats.totalHutang)}
          tone={stats.totalHutang > 0 ? 'negative' : 'default'}
        />
      </div>
    </section>
  )
}
