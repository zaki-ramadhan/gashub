import { supabase } from '@lib/supabase'
import { sanitizeTextFinal } from '@utils/sanitize'

export async function fetchInventory() {
  const { data, error } = await supabase
    .from('inventori_gas')
    .select('id, stok_isi, harga_beli_acuan, harga_jual_acuan, updated_at')
    .eq('id', 1)
    .single()

  if (error) throw new Error('Gagal memuat sisa stok gas.')
  return data
}

export async function fetchStockHistory({ fromIso, toIso }) {
  let query = supabase
    .from('transaksi_stok')
    .select('id, jenis, jumlah, stok_setelah, harga_satuan, keterangan, created_at')
    .order('created_at', { ascending: false })
    .limit(100)

  if (fromIso) query = query.gte('created_at', fromIso)
  if (toIso) query = query.lte('created_at', toIso)

  const { data, error } = await query
  if (error) throw new Error('Gagal memuat riwayat keluar masuk gas.')
  return data ?? []
}

export async function fetchOrders({ fromIso, toIso }) {
  let query = supabase
    .from('pesanan')
    .select(
      'id, pelanggan_id, nama_pembeli_umum, jumlah_tabung, harga_modal_satuan, harga_jual_satuan, total_tagihan, total_dibayar, sisa_hutang, keuntungan, status_bayar, catatan, tanggal_transaksi, pelanggan(nama)',
    )
    .order('tanggal_transaksi', { ascending: false })
    .limit(150)

  if (fromIso) query = query.gte('tanggal_transaksi', fromIso)
  if (toIso) query = query.lte('tanggal_transaksi', toIso)

  const { data, error } = await query
  if (error) throw new Error('Gagal memuat daftar penjualan gas.')
  return data ?? []
}

export async function recordGasIn({ jumlah, hargaBeliSatuan, hargaJualBaru, keterangan }) {
  const { data, error } = await supabase.rpc('rpc_catat_gas_masuk', {
    p_jumlah: jumlah,
    p_harga_beli_satuan: hargaBeliSatuan,
    p_harga_jual_baru: hargaJualBaru || null,
    p_keterangan: sanitizeTextFinal(keterangan) || 'Gas masuk',
  })

  if (error) throw new Error(error.message || 'Gagal mencatat gas masuk.')
  return data
}

export async function recordGasSale({
  jumlah,
  hargaJualSatuan,
  nominalDibayar,
  pelangganId,
  namaPembeliUmum,
  catatan,
}) {
  const { data, error } = await supabase.rpc('rpc_catat_penjualan_gas', {
    p_jumlah: jumlah,
    p_harga_jual_satuan: hargaJualSatuan,
    p_nominal_dibayar: nominalDibayar,
    p_pelanggan_id: pelangganId || null,
    p_nama_pembeli_umum: sanitizeTextFinal(namaPembeliUmum),
    p_catatan: sanitizeTextFinal(catatan),
  })

  if (error) throw new Error(error.message || 'Gagal mencatat penjualan gas.')
  return data
}

export async function adjustGasStock({ jenis, jumlah, keterangan }) {
  const { data, error } = await supabase.rpc('rpc_koreksi_stok', {
    p_jenis: jenis,
    p_jumlah: jumlah,
    p_keterangan: sanitizeTextFinal(keterangan),
  })

  if (error) throw new Error(error.message || 'Gagal menyesuaikan stok gas.')
  return data
}

