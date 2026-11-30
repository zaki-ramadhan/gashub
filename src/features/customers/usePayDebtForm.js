import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { payCustomerDebt } from '@services/customerService'
import { validateOptionalText, validatePastOrTodayDate, validatePositiveInt } from '@utils/validators'

export function usePayDebtForm({
  isOpen,
  onClose,
  customersWithDebt = [],
  initialCustomerId = '',
}) {
  const toast = useToast()
  const [customerId, setCustomerId] = useState('')
  const [nominal, setNominal] = useState(0)
  const [tanggal, setTanggal] = useState(() => new Date())
  const [catatan, setCatatan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const selectedCustomer = customersWithDebt.find((c) => c.id === customerId)

  useEffect(() => {
    if (isOpen) {
      const target =
        customersWithDebt.find((c) => c.id === initialCustomerId) || customersWithDebt[0]
      setCustomerId(target?.id || '')
      setNominal(Number(target?.total_debt || 0))
      setTanggal(new Date())
      setCatatan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, customersWithDebt, initialCustomerId])

  const handleSelectCustomer = (nextId) => {
    setCustomerId(nextId)
    const found = customersWithDebt.find((c) => c.id === nextId)
    setNominal(Number(found?.total_debt || 0))
  }

  const validate = () => {
    const next = {}
    if (!customerId) next.customerId = 'Pilih nama pelanggan terlebih dahulu.'
    const nomErr = validatePositiveInt(nominal, 'Nominal bayar')
    if (nomErr) next.nominal = nomErr
    if (selectedCustomer && nominal > selectedCustomer.total_debt) {
      next.nominal = 'Nominal bayar melebihi total hutang pelanggan.'
    }
    const catErr = validateOptionalText(catatan, 'Catatan', 200)
    if (catErr) next.catatan = catErr
    const tglErr = validatePastOrTodayDate(tanggal, 'Tanggal bayar')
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
      await payCustomerDebt({ customerId, nominalBayar: nominal, catatan, tanggal })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PESANAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      toast.success('Pembayaran dicatat')
      onClose()
    } catch (err) {
      const msg = err.message || 'Gagal mencatat pembayaran hutang.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return {
    customerId,
    handleSelectCustomer,
    nominal,
    setNominal,
    tanggal,
    setTanggal,
    catatan,
    setCatatan,
    selectedCustomer,
    errors,
    formError,
    submitting,
    handleSubmit,
  }
}
