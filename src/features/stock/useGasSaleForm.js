import { useEffect, useState } from 'react'
import { useToast } from '@components/feedback/ToastContext'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { recordGasSale } from '@services/stockService'
import { multiplyInt, subtractInt } from '@utils/math'
import {
  validateNonNegativeInt,
  validateOptionalText,
  validatePastOrTodayDate,
  validatePositiveInt,
  validateRequiredText,
} from '@utils/validators'

export function useGasSaleForm({ isOpen, onClose, inventory }) {
  const toast = useToast()
  const [jumlah, setJumlah] = useState(1)
  const [hargaJual, setHargaJual] = useState(0)
  const [caraBayar, setCaraBayar] = useState('lunas')
  const [nominalBayar, setNominalBayar] = useState(0)
  const [pelangganId, setPelangganId] = useState('')
  const [namaPelanggan, setNamaPelanggan] = useState('')
  const [tanggal, setTanggal] = useState(() => new Date())
  const [catatan, setCatatan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const stokSaatIni = Number(inventory?.filled_stock || 0)
  const isOutOfStock = stokSaatIni <= 0
  const liveStockError =
    !isOutOfStock && jumlah > stokSaatIni
      ? `Stok gas hanya tersisa ${stokSaatIni} tabung.`
      : ''

  const totalTagihan = multiplyInt(jumlah, hargaJual)
  const dibayarEfektif = caraBayar === 'lunas' ? totalTagihan : nominalBayar
  const sisaHutang = Math.max(0, subtractInt(totalTagihan, dibayarEfektif))

  useEffect(() => {
    if (isOpen) {
      setJumlah(1)
      setHargaJual(Number(inventory?.reference_sell_price || 20000))
      setCaraBayar('lunas')
      setNominalBayar(0)
      setPelangganId('')
      setNamaPelanggan('')
      setTanggal(new Date())
      setCatatan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, inventory])

  const validate = () => {
    const next = {}
    const jmlErr = validatePositiveInt(jumlah, 'Jumlah tabung', 10000)
    if (jmlErr) next.jumlah = jmlErr
    if (!next.jumlah && jumlah > stokSaatIni) {
      next.jumlah = `Stok gas kurang. Sisa saat ini: ${stokSaatIni} tabung.`
    }
    const hargaErr = validatePositiveInt(hargaJual, 'Harga jual per tabung')
    if (hargaErr) next.hargaJual = hargaErr
    if (!pelangganId) {
      const nameErr = validateRequiredText(namaPelanggan, 'Nama pelanggan', 2, 80)
      if (nameErr) next.pelanggan = nameErr
    }
    if (caraBayar === 'cicil') {
      const bayarErr = validateNonNegativeInt(nominalBayar, 'Uang diterima', totalTagihan)
      if (bayarErr) next.nominalBayar = bayarErr
      if (nominalBayar > totalTagihan) {
        next.nominalBayar = 'Uang diterima tidak boleh melebihi total tagihan.'
      }
    }
    const catErr = validateOptionalText(catatan, 'Catatan', 200)
    if (catErr) next.catatan = catErr
    const tglErr = validatePastOrTodayDate(tanggal, 'Tanggal penjualan')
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
      await recordGasSale({
        jumlah,
        hargaJualSatuan: hargaJual,
        nominalDibayar: dibayarEfektif,
        pelangganId: pelangganId || null,
        namaPembeliUmum: pelangganId ? '' : namaPelanggan,
        catatan,
        tanggal,
      })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.INVENTORI }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PESANAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOK_RIWAYAT }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      toast.success('Penjualan disimpan')
      onClose()
    } catch (err) {
      const msg = err.message || 'Gagal mencatat penjualan gas.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return {
    jumlah, setJumlah,
    hargaJual, setHargaJual,
    caraBayar, setCaraBayar,
    nominalBayar, setNominalBayar,
    pelangganId, setPelangganId,
    namaPelanggan, setNamaPelanggan,
    tanggal, setTanggal,
    catatan, setCatatan,
    errors, formError, submitting,
    stokSaatIni, isOutOfStock, liveStockError,
    totalTagihan, sisaHutang,
    handleSubmit,
  }
}

