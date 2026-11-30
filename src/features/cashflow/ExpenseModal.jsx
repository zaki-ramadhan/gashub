import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { Button } from '@components/ui/Button'
import { CustomDatePicker } from '@components/ui/CustomDatePicker'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { recordOperationalExpense } from '@services/cashflowService'
import { validatePastOrTodayDate, validatePositiveInt, validateRequiredText } from '@utils/validators'

export function ExpenseModal({ isOpen, onClose }) {
  const toast = useToast()
  const [nominal, setNominal] = useState(0)
  const [tanggal, setTanggal] = useState(() => new Date())
  const [keterangan, setKeterangan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setNominal(0)
      setTanggal(new Date())
      setKeterangan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen])

  const validate = () => {
    const next = {}
    const nomErr = validatePositiveInt(nominal, 'Nominal pengeluaran')
    if (nomErr) next.nominal = nomErr
    const ketErr = validateRequiredText(keterangan, 'Keterangan pengeluaran', 3, 200)
    if (ketErr) next.keterangan = ketErr
    const tglErr = validatePastOrTodayDate(tanggal, 'Tanggal pengeluaran')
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
      await recordOperationalExpense({ nominal, keterangan, tanggal })
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS })
      toast.success('Pengeluaran dicatat')
      onClose()
    } catch (err) {
      const msg = err.message || 'Gagal mencatat pengeluaran.'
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
      title="Catat Uang Keluar"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" form="expense-form" loading={submitting}>
            Simpan Pengeluaran
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {formError}
          </p>
        )}

        <NumericInput
          id="exp-nominal"
          label="Nominal Uang Keluar"
          value={nominal}
          onChange={setNominal}
          prefix="Rp"
          error={errors.nominal}
          allowZero={false}
          required
        />

        <CustomDatePicker
          id="exp-tanggal"
          label="Tanggal Pengeluaran"
          value={tanggal}
          onChange={setTanggal}
          error={errors.tanggal}
        />

        <Input
          id="exp-ket"
          label="Keterangan"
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

