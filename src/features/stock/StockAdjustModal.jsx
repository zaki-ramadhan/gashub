import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { Button } from '@components/ui/Button'
import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { adjustGasStock } from '@services/stockService'
import { validatePastOrTodayDate, validatePositiveInt, validateRequiredText } from '@utils/validators'

export function StockAdjustModal({ isOpen, onClose, inventory }) {
  const toast = useToast()
  const [jenis, setJenis] = useState('ADJUST_SUB')
  const [jumlah, setJumlah] = useState(0)
  const [tanggal, setTanggal] = useState(() => new Date())
  const [keterangan, setKeterangan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setJenis('ADJUST_SUB')
      setJumlah(0)
      setTanggal(new Date())
      setKeterangan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen])

  const validate = () => {
    const next = {}
    const jmlErr = validatePositiveInt(jumlah, 'Jumlah koreksi', 5000)
    if (jmlErr) next.jumlah = jmlErr
    if (jenis === 'ADJUST_SUB' && jumlah > Number(inventory?.filled_stock || 0)) {
      next.jumlah = 'Pengurangan melebihi sisa stok saat ini.'
    }
    const ketErr = validateRequiredText(keterangan, 'Alasan penyesuaian', 3, 200)
    if (ketErr) next.keterangan = ketErr
    const tglErr = validatePastOrTodayDate(tanggal, 'Tanggal penyesuaian')
    if (tglErr) next.tanggal = tglErr
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await adjustGasStock({ jenis, jumlah, keterangan, tanggal })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.INVENTORI }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOK_RIWAYAT }),
      ])
      toast.success('Stok disesuaikan')
      onClose()
    } catch (err) {
      const msg = err.message || 'Gagal menyimpan penyesuaian stok.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Sesuaikan Stok"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" form="stock-adjust-form" loading={submitting}>
            Simpan Penyesuaian
          </Button>
        </>
      }
    >
      <form id="stock-adjust-form" onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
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
            { value: 'ADJUST_SUB', label: 'Kurangi Stok' },
            { value: 'ADJUST_ADD', label: 'Tambah Stok' },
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

        <CustomDatePicker
          id="adjust-tanggal"
          label="Tanggal Penyesuaian"
          value={tanggal}
          onChange={setTanggal}
          error={errors.tanggal}
        />

        <Input
          id="adjust-alasan"
          label="Alasan Penyesuaian"
          value={keterangan}
          onChange={setKeterangan}
          error={errors.keterangan}
          maxLength={200}
          required
        />
      </form>
    </Modal>
  )
}

