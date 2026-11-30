import { supabase } from '@lib/supabase'
import { sanitizePhone, sanitizeTextFinal } from '@utils/sanitize'

export async function fetchCustomers() {
  const { data, error } = await supabase
    .from('pelanggan')
    .select('id, nama, no_hp, catatan, total_hutang, aktif, created_at')
    .eq('aktif', true)
    .order('total_hutang', { ascending: false })
    .order('nama', { ascending: true })

  if (error) throw new Error('Gagal memuat daftar pelanggan.')
  return data ?? []
}

export async function createCustomer({ nama, noHp, catatan }) {
  const { data, error } = await supabase
    .from('pelanggan')
    .insert({
      nama: sanitizeTextFinal(nama),
      no_hp: sanitizePhone(noHp),
      catatan: sanitizeTextFinal(catatan),
    })
    .select('id, nama, no_hp, catatan, total_hutang')
    .single()

  if (error) throw new Error(error.message || 'Gagal menambahkan pelanggan.')
  return data
}

export async function fetchCustomerDetail(pelangganId) {
  const [ordersRes, paymentsRes] = await Promise.all([
    supabase
      .from('pesanan')
      .select(
        'id, jumlah_tabung, total_tagihan, total_dibayar, sisa_hutang, status_bayar, catatan, tanggal_transaksi',
      )
      .eq('pelanggan_id', pelangganId)
      .order('tanggal_transaksi', { ascending: false })
      .limit(50),
    supabase
      .from('pembayaran_hutang')
      .select('id, pesanan_id, nominal_bayar, sisa_hutang_setelah, catatan, tanggal_bayar')
      .eq('pelanggan_id', pelangganId)
      .order('tanggal_bayar', { ascending: false })
      .limit(50),
  ])

  if (ordersRes.error) throw new Error('Gagal memuat riwayat pesanan pelanggan.')
  if (paymentsRes.error) throw new Error('Gagal memuat riwayat cicilan pelanggan.')

  return {
    orders: ordersRes.data ?? [],
    payments: paymentsRes.data ?? [],
  }
}

export async function payCustomerDebt({ pesananId, nominalBayar, catatan }) {
  const { data, error } = await supabase.rpc('rpc_bayar_hutang', {
    p_pesanan_id: pesananId,
    p_nominal_bayar: nominalBayar,
    p_catatan: sanitizeTextFinal(catatan),
  })

  if (error) throw new Error(error.message || 'Gagal mencatat pembayaran hutang.')
  return data
}

