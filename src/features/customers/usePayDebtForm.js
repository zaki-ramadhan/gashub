import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { payCustomerDebt } from '@services/customerService'
import { validateOptionalText, validatePastOrTodayDate, validatePositiveInt } from '@utils/validators'

export function usePayDebtForm({ isOpen, onClose, unpaidOrders = [] }) {
  const toast = useToast()
  const [pesananId, setPesananId] = useState('')
  const [nominal, setNominal] = useState(0)
  const [tanggal, setTanggal] = useState(() => new Date())
  const [catatan, setCatatan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const selectedOrder = unpaidOrders.find((o) => o.id === pesananId)

  useEffect(() => {
    if (isOpen) {
      setPesananId(unpaidOrders[0]?.id || '')
      setNominal(Number(unpaidOrders[0]?.remaining_debt || 0))
      setTanggal(new Date())
      setCatatan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, unpaidOrders])

  const handleSelectOrder = (nextId) => {
    setPesananId(nextId)
    const found = unpaidOrders.find((o) => o.id === nextId)
    setNominal(Number(found?.remaining_debt || 0))
  }

  const validate = () => {
    const next = {}
    if (!pesananId) next.pesananId = 'Pilih transaksi hutang terlebih dahulu.'
    const nomErr = validatePositiveInt(nominal, 'Nominal bayar')
    if (nomErr) next.nominal = nomErr
    if (selectedOrder && nominal > selectedOrder.remaining_debt) {
      next.nominal = 'Nominal bayar melebihi sisa hutang.'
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
      await payCustomerDebt({ pesananId, nominalBayar: nominal, catatan, tanggal })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PESANAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      toast.success('Pembayaran dicatat')
      onClose()
    } catch (err) {
      setFormError(err.message || 'Gagal mencatat pembayaran hutang.')
    } finally {
      setSubmitting(false)
    }
  }

  return {
    pesananId, handleSelectOrder,
    nominal, setNominal,
    tanggal, setTanggal,
    catatan, setCatatan,
    selectedOrder, errors, formError, submitting,
    handleSubmit,
  }
}

