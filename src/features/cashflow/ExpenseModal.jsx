import { useEffect, useState } from 'react'
import { Button } from '@components/ui/Button'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { recordOperationalExpense } from '@services/cashflowService'
import { validatePositiveInt, validateRequiredText } from '@utils/validators'

export function ExpenseModal({ isOpen, onClose }) {
  const [nominal, setNominal] = useState(0)
  const [keterangan, setKeterangan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setNominal(0)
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
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await recordOperationalExpense({ nominal, keterangan })
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS })
      onClose()
    } catch (err) {
      setFormError(err.message || 'Gagal mencatat pengeluaran.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Catat Uang Keluar">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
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
          prefix="Rp."
          error={errors.nominal}
          allowZero={false}
          required
        />

        <Input
          id="exp-ket"
          label="Keterangan"
          value={keterangan}
          onChange={setKeterangan}
          placeholder="Contoh: Bensin antar gas"
          error={errors.keterangan}
          maxLength={200}
          required
        />

        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Pengeluaran
          </Button>
        </div>
      </form>
    </Modal>
  )
}

