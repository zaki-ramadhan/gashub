import { useEffect, useState } from 'react'
import { Button } from '@components/ui/Button'
import { CustomSelect } from '@components/ui/CustomSelect'
import { Input } from '@components/ui/Input'
import { Modal } from '@components/ui/Modal'
import { NumericInput } from '@components/ui/NumericInput'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { recordGasSale } from '@services/stockService'
import { formatRupiah } from '@utils/formatters'
import { multiplyInt, subtractInt } from '@utils/math'
import { validateNonNegativeInt, validatePositiveInt } from '@utils/validators'

export function GasSaleModal({ isOpen, onClose, inventory, customers = [] }) {
  const [jumlah, setJumlah] = useState(1)
  const [hargaJual, setHargaJual] = useState(0)
  const [caraBayar, setCaraBayar] = useState('lunas')
  const [nominalBayar, setNominalBayar] = useState(0)
  const [pelangganId, setPelangganId] = useState('')
  const [namaUmum, setNamaUmum] = useState('')
  const [catatan, setCatatan] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const totalTagihan = multiplyInt(jumlah, hargaJual)
  const dibayarEfektif = caraBayar === 'lunas' ? totalTagihan : nominalBayar
  const sisaHutang = Math.max(0, subtractInt(totalTagihan, dibayarEfektif))

  useEffect(() => {
    if (isOpen) {
      const defaultPrice = Number(inventory?.harga_jual_acuan || 20000)
      setJumlah(1)
      setHargaJual(defaultPrice)
      setCaraBayar('lunas')
      setNominalBayar(0)
      setPelangganId('')
      setNamaUmum('')
      setCatatan('')
      setErrors({})
      setFormError('')
    }
  }, [isOpen, inventory])

  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: c.nama,
    hint: c.total_hutang > 0 ? `Hutang ${formatRupiah(c.total_hutang)}` : '',
  }))

  const validate = () => {
    const next = {}
    const jmlErr = validatePositiveInt(jumlah, 'Jumlah tabung', 10000)
    if (jmlErr) next.jumlah = jmlErr

    const stokSaatIni = Number(inventory?.stok_isi || 0)
    if (!next.jumlah && jumlah > stokSaatIni) {
      next.jumlah = `Stok gas kurang. Sisa saat ini: ${stokSaatIni} tabung.`
    }

    const hargaErr = validatePositiveInt(hargaJual, 'Harga jual per tabung')
    if (hargaErr) next.hargaJual = hargaErr

    if (caraBayar === 'cicil') {
      const bayarErr = validateNonNegativeInt(nominalBayar, 'Uang diterima', totalTagihan)
      if (bayarErr) next.nominalBayar = bayarErr
      if (nominalBayar > totalTagihan) {
        next.nominalBayar = 'Uang diterima tidak boleh melebihi total tagihan.'
      }
      if (sisaHutang > 0 && !pelangganId) {
        next.pelangganId = 'Pilih nama pelanggan jika pembayaran belum lunas.'
      }
    }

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
        namaPembeliUmum: pelangganId ? '' : namaUmum,
        catatan,
      })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.INVENTORI }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PESANAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOK_RIWAYAT }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PELANGGAN }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ARUS_KAS }),
      ])
      onClose()
    } catch (err) {
      setFormError(err.message || 'Gagal mencatat penjualan gas.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Catat Jual Gas">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-base text-red-700">
            {formError}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <NumericInput
            id="sale-jumlah"
            label="Jumlah Tabung"
            value={jumlah}
            onChange={setJumlah}
            suffix="Tabung"
            error={errors.jumlah}
            allowZero={false}
            required
          />
          <NumericInput
            id="sale-harga"
            label="Harga Jual per Tabung"
            value={hargaJual}
            onChange={setHargaJual}
            prefix="Rp."
            error={errors.hargaJual}
            required
          />
        </div>

        <CustomSelect
          id="sale-cara-bayar"
          label="Pembayaran"
          value={caraBayar}
          onChange={setCaraBayar}
          options={[
            { value: 'lunas', label: 'Bayar Lunas Langsung' },
            { value: 'cicil', label: 'Cicil atau Hutang' },
          ]}
          required
        />

        {caraBayar === 'cicil' && (
          <NumericInput
            id="sale-dibayar"
            label="Uang Diterima Sekarang"
            value={nominalBayar}
            onChange={setNominalBayar}
            prefix="Rp."
            error={errors.nominalBayar}
          />
        )}

        <CustomSelect
          id="sale-pelanggan"
          label={caraBayar === 'cicil' && sisaHutang > 0 ? 'Nama Pelanggan' : 'Pelanggan Terdaftar (Opsional)'}
          value={pelangganId}
          onChange={setPelangganId}
          options={customerOptions}
          placeholder="Pilih pelanggan"
          error={errors.pelangganId}
          required={caraBayar === 'cicil' && sisaHutang > 0}
        />

        {!pelangganId && caraBayar === 'lunas' && (
          <Input
            id="sale-umum"
            label="Nama Pembeli (Opsional)"
            value={namaUmum}
            onChange={setNamaUmum}
            placeholder="Contoh: Ibu Siti"
          />
        )}

        <Input
          id="sale-catatan"
          label="Catatan (Opsional)"
          value={catatan}
          onChange={setCatatan}
          placeholder="Contoh: Diantar ke rumah"
          maxLength={200}
        />

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-base text-zinc-700">Total Tagihan</span>
            <span className="text-base font-medium text-zinc-900">{formatRupiah(totalTagihan)}</span>
          </div>
          {sisaHutang > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-base text-red-700">Sisa Hutang</span>
              <span className="text-base font-medium text-red-700">{formatRupiah(sisaHutang)}</span>
            </div>
          )}
        </div>

        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Penjualan
          </Button>
        </div>
      </form>
    </Modal>
  )
}

