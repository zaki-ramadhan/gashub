import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { Button } from '@components/ui/Button'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { createCustomer, updateCustomer } from '@services/customerService'
import { sanitizePhone } from '@utils/sanitize'
import { validateOptionalPhone, validateOptionalText, validateRequiredText } from '@utils/validators'

export function CustomerFormModal({ isOpen, onClose, customer = null }) {
  const toast = useToast()
  const isEdit = Boolean(customer)
  const [nama, setNama] = useState('')
  const [noHp, setNoHp] = useState('')
  const [catatan, setCatatan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setNama(customer?.name || '')
      setNoHp(customer?.phone || '')
      setCatatan(customer?.notes || '')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, customer])

  const validate = () => {
    const next = {}
    const namaErr = validateRequiredText(nama, 'Nama pelanggan', 2, 80)
    if (namaErr) next.nama = namaErr
    const hpErr = validateOptionalPhone(noHp)
    if (hpErr) next.noHp = hpErr
    const catErr = validateOptionalText(catatan, 'Catatan', 200)
    if (catErr) next.catatan = catErr
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      if (isEdit) {
        await updateCustomer({ id: customer.id, nama, noHp, catatan })
        toast.success('Pelanggan diperbarui')
      } else {
        await createCustomer({ nama, noHp, catatan })
        toast.success('Pelanggan ditambahkan')
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PESANAN }),
      ])
      onClose()
    } catch (err) {
      const msg = err.message || 'Gagal menyimpan data pelanggan.'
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
      title={isEdit ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" form="customer-form" loading={submitting}>
            {isEdit ? 'Simpan Perubahan' : 'Simpan Pelanggan'}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {formError}
          </p>
        )}

        <Input
          id="cust-nama"
          label="Nama Pelanggan"
          value={nama}
          onChange={setNama}
          error={errors.nama}
          maxLength={80}
          required
        />

        <Input
          id="cust-hp"
          label="Nomor HP (Opsional)"
          value={noHp}
          onChange={(val) => setNoHp(sanitizePhone(val))}
          error={errors.noHp}
          maxLength={15}
        />

        <Input
          id="cust-catatan"
          label="Catatan / Alamat (Opsional)"
          value={catatan}
          onChange={setCatatan}
          error={errors.catatan}
          maxLength={200}
        />
      </form>
    </Modal>
  )
}
