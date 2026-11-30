import { useEffect, useState } from 'react'
import { Button } from '@components/ui/Button'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { recordGasIn } from '@services/stockService'
import { formatRupiah } from '@utils/formatters'
import { multiplyInt } from '@utils/math'
import { validateNonNegativeInt, validatePositiveInt } from '@utils/validators'

export function GasInModal({ isOpen, onClose, inventory }) {
  const [jumlah, setJumlah] = useState(0)
  const [hargaBeli, setHargaBeli] = useState(0)
  const [hargaJual, setHargaJual] = useState(0)
  const [keterangan, setKeterangan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setJumlah(0)
      setHargaBeli(Number(inventory?.harga_beli_acuan || 16000))
      setHargaJual(Number(inventory?.harga_jual_acuan || 20000))
      setKeterangan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, inventory])

  const totalBelanja = multiplyInt(jumlah, hargaBeli)

  const validate = () => {
    const next = {}
    const jmlErr = validatePositiveInt(jumlah, 'Jumlah tabung', 10000)
    if (jmlErr) next.jumlah = jmlErr
    const beliErr = validateNonNegativeInt(hargaBeli, 'Harga beli per tabung')
    if (beliErr) next.hargaBeli = beliErr
    const jualErr = validatePositiveInt(hargaJual, 'Harga jual per tabung')
    if (jualErr) next.hargaJual = jualErr
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await recordGasIn({
        jumlah,
        hargaBeliSatuan: hargaBeli,
        hargaJualBaru: hargaJual,
        keterangan,
      })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.INVENTORI }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOK_RIWAYAT }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      onClose()
    } catch (err) {
      setFormError(err.message || 'Gagal mencatat gas masuk.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Catat Gas Masuk">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {formError}
          </p>
        )}

        <NumericInput
          id="gas-in-jumlah"
          label="Jumlah Tabung Masuk"
          value={jumlah}
          onChange={setJumlah}
          suffix="Tabung"
          error={errors.jumlah}
          allowZero={false}
          required
        />

        <NumericInput
          id="gas-in-beli"
          label="Harga Beli per Tabung"
          value={hargaBeli}
          onChange={setHargaBeli}
          prefix="Rp."
          error={errors.hargaBeli}
          required
        />

        <NumericInput
          id="gas-in-jual"
          label="Harga Jual Acuan"
          value={hargaJual}
          onChange={setHargaJual}
          prefix="Rp."
          error={errors.hargaJual}
          required
        />

        <Input
          id="gas-in-ket"
          label="Catatan (Opsional)"
          value={keterangan}
          onChange={setKeterangan}
          placeholder="Contoh: Kiriman pagi dari agen"
          maxLength={200}
        />

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex items-center justify-between">
          <span className="text-base text-zinc-700">Total Uang Belanja</span>
          <span className="text-base font-medium text-zinc-900">{formatRupiah(totalBelanja)}</span>
        </div>

        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Gas Masuk
          </Button>
        </div>
      </form>
    </Modal>
  )
}

