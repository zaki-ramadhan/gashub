import { Button } from '@components/ui/Button'
import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { usePayDebtForm } from '@features/customers/usePayDebtForm'
import { formatRupiah } from '@utils/formatters'

export function PayDebtModal({
  isOpen,
  onClose,
  customersWithDebt = [],
  initialCustomerId = '',
}) {
  const form = usePayDebtForm({ isOpen, onClose, customersWithDebt, initialCustomerId })

  const customerOptions = customersWithDebt.map((c) => ({
    value: c.id,
    label: c.name,
    hint: formatRupiah(c.total_debt),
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
            disabled={customersWithDebt.length === 0}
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
          id="debt-customer"
          label="Pilih Pelanggan"
          value={form.customerId}
          onChange={form.handleSelectCustomer}
          options={customerOptions}
          placeholder="Belum ada hutang aktif"
          error={form.errors.customerId}
          required
        />

        {form.selectedCustomer && (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex items-center justify-between">
            <span className="text-base text-zinc-700">Total Hutang Saat Ini</span>
            <span className="text-base font-medium text-red-700">
              {formatRupiah(form.selectedCustomer.total_debt)}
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
