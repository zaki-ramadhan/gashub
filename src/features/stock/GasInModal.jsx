import { Button } from '@components/ui/Button'
import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { useGasInForm } from '@features/stock/useGasInForm'
import { formatRupiah } from '@utils/formatters'

export function GasInModal({ isOpen, onClose, inventory }) {
  const form = useGasInForm({ isOpen, onClose, inventory })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Gas Masuk"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.submitting}>
            Batal
          </Button>
          <Button type="submit" form="gas-in-form" loading={form.submitting}>
            Simpan Gas Masuk
          </Button>
        </>
      }
    >
      <form id="gas-in-form" onSubmit={form.handleSubmit} className="flex flex-col gap-3" noValidate>
        {form.formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {form.formError}
          </p>
        )}

        <NumericInput
          id="gas-in-jumlah"
          label="Jumlah Tabung Masuk"
          value={form.jumlah}
          onChange={form.setJumlah}
          suffix="Tabung"
          error={form.errors.jumlah}
          allowZero={false}
          required
        />

        <NumericInput
          id="gas-in-beli"
          label="Harga Beli per Tabung"
          value={form.hargaBeli}
          onChange={form.setHargaBeli}
          prefix="Rp"
          error={form.errors.hargaBeli}
          required
        />

        <NumericInput
          id="gas-in-jual"
          label="Harga Jual Acuan"
          value={form.hargaJual}
          onChange={form.setHargaJual}
          prefix="Rp"
          error={form.errors.hargaJual}
          required
        />

        <CustomDatePicker
          id="gas-in-tanggal"
          label="Tanggal Gas Masuk"
          value={form.tanggal}
          onChange={form.setTanggal}
          error={form.errors.tanggal}
        />

        <Input
          id="gas-in-ket"
          label="Catatan (Opsional)"
          value={form.keterangan}
          onChange={form.setKeterangan}
          error={form.errors.keterangan}
          maxLength={200}
        />

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex items-center justify-between">
          <span className="text-base text-zinc-700">Total Uang Belanja</span>
          <span className="text-base font-medium text-zinc-900">
            {formatRupiah(form.totalBelanja)}
          </span>
        </div>
      </form>
    </Modal>
  )
}
