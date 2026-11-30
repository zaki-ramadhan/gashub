import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { recordGasIn } from '@services/stockService'
import { multiplyInt } from '@utils/math'
import {
  validateNonNegativeInt,
  validateOptionalText,
  validatePastOrTodayDate,
  validatePositiveInt,
} from '@utils/validators'

export function useGasInForm({ isOpen, onClose, inventory }) {
  const toast = useToast()
  const [jumlah, setJumlah] = useState(0)
  const [hargaBeli, setHargaBeli] = useState(0)
  const [hargaJual, setHargaJual] = useState(0)
  const [tanggal, setTanggal] = useState(() => new Date())
  const [keterangan, setKeterangan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setJumlah(0)
      setHargaBeli(Number(inventory?.reference_buy_price || 16000))
      setHargaJual(Number(inventory?.reference_sell_price || 20000))
      setTanggal(new Date())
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
    const ketErr = validateOptionalText(keterangan, 'Catatan', 200)
    if (ketErr) next.keterangan = ketErr
    const tglErr = validatePastOrTodayDate(tanggal, 'Tanggal gas masuk')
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
      await recordGasIn({
        jumlah,
        hargaBeliSatuan: hargaBeli,
        hargaJualBaru: hargaJual,
        keterangan,
        tanggal,
      })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.INVENTORI }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOK_RIWAYAT }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      toast.success('Gas masuk disimpan')
      onClose()
    } catch (err) {
      const msg = err.message || 'Gagal mencatat gas masuk.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return {
    jumlah, setJumlah,
    hargaBeli, setHargaBeli,
    hargaJual, setHargaJual,
    tanggal, setTanggal,
    keterangan, setKeterangan,
    errors, formError, submitting, totalBelanja,
    handleSubmit,
  }
}

