import { useEffect, useState } from 'react'
import { Button } from '@components/ui/Button'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { adjustGasStock } from '@services/stockService'
import { validatePositiveInt, validateRequiredText } from '@utils/validators'

export function StockAdjustModal({ isOpen, onClose, inventory }) {
  const [jenis, setJenis] = useState('KOREKSI_KURANG')
  const [jumlah, setJumlah] = useState(0)
  const [keterangan, setKeterangan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setJenis('KOREKSI_KURANG')
      setJumlah(0)
      setKeterangan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen])

  const validate = () => {
    const next = {}
    const jmlErr = validatePositiveInt(jumlah, 'Jumlah koreksi', 5000)
    if (jmlErr) next.jumlah = jmlErr
    if (jenis === 'KOREKSI_KURANG' && jumlah > Number(inventory?.stok_isi || 0)) {
      next.jumlah = 'Pengurangan melebihi sisa stok saat ini.'
    }
    const ketErr = validateRequiredText(keterangan, 'Alasan penyesuaian', 3, 200)
    if (ketErr) next.keterangan = ketErr
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await adjustGasStock({ jenis, jumlah, keterangan })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.INVENTORI }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOK_RIWAYAT }),
      ])
      onClose()
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan penyesuaian stok.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Sesuaikan Stok">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <p className="text-base text-zinc-700">
          Gunakan menu ini jika jumlah tabung fisik berbeda karena bocor, tukar, atau salah hitung.
        </p>

        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {formError}
          </p>
        )}

        <CustomSelect
          id="adjust-jenis"
          label="Jenis Penyesuaian"
          value={jenis}
          onChange={setJenis}
          options={[
            { value: 'KOREKSI_KURANG', label: 'Kurangi Stok' },
            { value: 'KOREKSI_TAMBAH', label: 'Tambah Stok' },
          ]}
          required
        />

        <NumericInput
          id="adjust-jumlah"
          label="Jumlah Tabung"
          value={jumlah}
          onChange={setJumlah}
          suffix="Tabung"
          error={errors.jumlah}
          allowZero={false}
          required
        />

        <Input
          id="adjust-alasan"
          label="Alasan Penyesuaian"
          value={keterangan}
          onChange={setKeterangan}
          placeholder="Contoh: 1 tabung bocor dikembalikan ke agen"
          error={errors.keterangan}
          maxLength={200}
          required
        />

        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Penyesuaian
          </Button>
        </div>
      </form>
    </Modal>
  )
}

