import { useEffect, useState } from 'react'
import { Button } from '@components/ui/Button'
import { CreatableSelect } from '@components/ui/CreatableSelect'
import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { useGasSaleForm } from '@features/stock/useGasSaleForm'
import { formatRupiah } from '@utils/formatters'

export function GasSaleModal({ isOpen, onClose, inventory, customers = [] }) {
  const form = useGasSaleForm({ isOpen, onClose, inventory })
  const [showExtra, setShowExtra] = useState(false)

  useEffect(() => {
    if (isOpen) setShowExtra(false)
  }, [isOpen])

  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: c.name,
    hint: c.total_debt > 0 ? `Hutang ${formatRupiah(c.total_debt)}` : '',
  }))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Jual Gas"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.submitting}>
            Batal
          </Button>
          <Button
            type="submit"
            form="gas-sale-form"
            loading={form.submitting}
            disabled={form.isOutOfStock || Boolean(form.liveStockError)}
          >
            Simpan Penjualan
          </Button>
        </>
      }
    >
      <form id="gas-sale-form" onSubmit={form.handleSubmit} className="flex flex-col gap-3" noValidate>
        {form.isOutOfStock && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            Stok gas sedang habis. Catat gas masuk terlebih dahulu sebelum mencatat penjualan.
          </p>
        )}

        {form.formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {form.formError}
          </p>
        )}

        <CreatableSelect
          id="sale-pelanggan"
          label="Nama Pelanggan"
          selectedId={form.pelangganId}
          textValue={form.namaPelanggan}
          onChange={({ selectedId, textValue }) => {
            form.setPelangganId(selectedId)
            form.setNamaPelanggan(textValue)
          }}
          options={customerOptions}
          error={form.errors.pelanggan}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <NumericInput
            id="sale-jumlah"
            label={`Jumlah Tabung (Stok: ${form.stokSaatIni})`}
            value={form.jumlah}
            onChange={form.setJumlah}
            suffix="Tabung"
            error={form.errors.jumlah || form.liveStockError}
            disabled={form.isOutOfStock}
            allowZero={false}
            required
          />
          <NumericInput
            id="sale-harga"
            label="Harga Jual per Tabung"
            value={form.hargaJual}
            onChange={form.setHargaJual}
            prefix="Rp"
            error={form.errors.hargaJual}
            required
          />
        </div>

        <CustomSelect
          id="sale-cara-bayar"
          label="Pembayaran"
          value={form.caraBayar}
          onChange={form.setCaraBayar}
          options={[
            { value: 'lunas', label: 'Bayar Lunas Langsung' },
            { value: 'cicil', label: 'Cicil atau Hutang' },
          ]}
          required
        />

        {form.caraBayar === 'cicil' && (
          <NumericInput
            id="sale-dibayar"
            label="Uang Diterima Sekarang"
            value={form.nominalBayar}
            onChange={form.setNominalBayar}
            prefix="Rp"
            error={form.errors.nominalBayar}
          />
        )}

        {!showExtra ? (
          <button
            type="button"
            onClick={() => setShowExtra(true)}
            className="self-start text-base text-zinc-700 underline hover:text-zinc-900 cursor-pointer"
          >
            Atur tanggal atau tambah catatan
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            <CustomDatePicker
              id="sale-tanggal"
              label="Tanggal Penjualan"
              value={form.tanggal}
              onChange={form.setTanggal}
              error={form.errors.tanggal}
            />

            <Input
              id="sale-catatan"
              label="Catatan (Opsional)"
              value={form.catatan}
              onChange={form.setCatatan}
              error={form.errors.catatan}
              maxLength={200}
            />
          </div>
        )}

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-base text-zinc-700">Total Tagihan</span>
            <span className="text-base font-medium text-zinc-900">
              {formatRupiah(form.totalTagihan)}
            </span>
          </div>
          {form.sisaHutang > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-base text-red-700">Sisa Hutang</span>
              <span className="text-base font-medium text-red-700">
                {formatRupiah(form.sisaHutang)}
              </span>
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}
