import { Button } from '@components/ui/Button'
import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { usePayDebtForm } from '@features/customers/usePayDebtForm'
import { formatRupiah, formatTanggalHumanis } from '@utils/formatters'

export function PayDebtModal({ isOpen, onClose, unpaidOrders = [] }) {
  const form = usePayDebtForm({ isOpen, onClose, unpaidOrders })

  const orderOptions = unpaidOrders.map((o) => ({
    value: o.id,
    label: `${o.customers?.name || 'Pelanggan'} (${formatTanggalHumanis(o.transaction_date)})`,
    hint: formatRupiah(o.remaining_debt),
  }))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Bayar Hutang"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.submitting}>
            Batal
          </Button>
          <Button
            type="submit"
            form="pay-debt-form"
            loading={form.submitting}
            disabled={unpaidOrders.length === 0}
          >
            Simpan Pembayaran
          </Button>
        </>
      }
    >
      <form id="pay-debt-form" onSubmit={form.handleSubmit} className="flex flex-col gap-3" noValidate>
        {form.formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {form.formError}
          </p>
        )}

        <CustomSelect
          id="debt-order"
          label="Pilih Hutang Pelanggan"
          value={form.pesananId}
          onChange={form.handleSelectOrder}
          options={orderOptions}
          placeholder="Belum ada hutang aktif"
          error={form.errors.pesananId}
          required
        />

        {form.selectedOrder && (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex items-center justify-between">
            <span className="text-base text-zinc-700">Sisa Hutang Saat Ini</span>
            <span className="text-base font-medium text-red-700">
              {formatRupiah(form.selectedOrder.remaining_debt)}
            </span>
          </div>
        )}

        <NumericInput
          id="debt-nominal"
          label="Nominal Dibayar"
          value={form.nominal}
          onChange={form.setNominal}
          prefix="Rp"
          error={form.errors.nominal}
          allowZero={false}
          required
        />

        <CustomDatePicker
          id="debt-tanggal"
          label="Tanggal Bayar"
          value={form.tanggal}
          onChange={form.setTanggal}
          error={form.errors.tanggal}
        />

        <Input
          id="debt-catatan"
          label="Catatan (Opsional)"
          value={form.catatan}
          onChange={form.setCatatan}
          error={form.errors.catatan}
          maxLength={200}
        />
      </form>
    </Modal>
  )
}
