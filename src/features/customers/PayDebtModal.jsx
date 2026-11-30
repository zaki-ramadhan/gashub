import { useEffect, useState } from 'react'
import { Button } from '@components/ui/Button'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { payCustomerDebt } from '@services/customerService'
import { formatRupiah, formatTanggalHumanis } from '@utils/formatters'
import { validatePositiveInt } from '@utils/validators'

export function PayDebtModal({ isOpen, onClose, unpaidOrders = [] }) {
  const [pesananId, setPesananId] = useState('')
  const [nominal, setNominal] = useState(0)
  const [catatan, setCatatan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const selectedOrder = unpaidOrders.find((o) => o.id === pesananId)

  useEffect(() => {
    if (isOpen) {
      const firstId = unpaidOrders[0]?.id || ''
      setPesananId(firstId)
      setNominal(Number(unpaidOrders[0]?.sisa_hutang || 0))
      setCatatan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, unpaidOrders])

  const orderOptions = unpaidOrders.map((o) => ({
    value: o.id,
    label: `${o.pelanggan?.nama || 'Pelanggan'} (${formatTanggalHumanis(o.tanggal_transaksi)})`,
    hint: formatRupiah(o.sisa_hutang),
  }))

  const handleSelectOrder = (nextId) => {
    setPesananId(nextId)
    const found = unpaidOrders.find((o) => o.id === nextId)
    setNominal(Number(found?.sisa_hutang || 0))
  }

  const validate = () => {
    const next = {}
    if (!pesananId) next.pesananId = 'Pilih transaksi hutang terlebih dahulu.'
    const nomErr = validatePositiveInt(nominal, 'Nominal bayar')
    if (nomErr) next.nominal = nomErr
    if (selectedOrder && nominal > selectedOrder.sisa_hutang) {
      next.nominal = 'Nominal bayar melebihi sisa hutang.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await payCustomerDebt({ pesananId, nominalBayar: nominal, catatan })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PESANAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      onClose()
    } catch (err) {
      setFormError(err.message || 'Gagal mencatat pembayaran hutang.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Catat Bayar Hutang">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {formError}
          </p>
        )}

        <CustomSelect
          id="debt-order"
          label="Pilih Hutang Pelanggan"
          value={pesananId}
          onChange={handleSelectOrder}
          options={orderOptions}
          placeholder="Belum ada hutang aktif"
          error={errors.pesananId}
          required
        />

        {selectedOrder && (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex items-center justify-between">
            <span className="text-base text-zinc-700">Sisa Hutang Saat Ini</span>
            <span className="text-base font-medium text-red-700">
              {formatRupiah(selectedOrder.sisa_hutang)}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <NumericInput
            id="debt-nominal"
            label="Nominal Dibayar"
            value={nominal}
            onChange={setNominal}
            prefix="Rp."
            error={errors.nominal}
            allowZero={false}
            required
          />
          {selectedOrder && (
            <button
              type="button"
              onClick={() => setNominal(Number(selectedOrder.sisa_hutang))}
              className="self-start text-base text-zinc-700 underline hover:text-zinc-900 cursor-pointer"
            >
              Isi lunas ({formatRupiah(selectedOrder.sisa_hutang)})
            </button>
          )}
        </div>

        <Input
          id="debt-catatan"
          label="Catatan (Opsional)"
          value={catatan}
          onChange={setCatatan}
          placeholder="Contoh: Titip bayar lewat anak"
          maxLength={200}
        />

        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" loading={submitting} disabled={unpaidOrders.length === 0}>
            Simpan Pembayaran
          </Button>
        </div>
      </form>
    </Modal>
  )
}

