import { supabase } from '@lib/supabase'
import { toFriendlyErrorMessage } from '@utils/errorMessages'
import { toTransactionIso } from '@utils/formatters'
import { sanitizeTextFinal } from '@utils/sanitize'

export async function fetchInventory() {
  const { data, error } = await supabase
    .from('gas_inventory')
    .select('id, filled_stock, reference_buy_price, reference_sell_price, updated_at')
    .eq('id', 1)
    .single()

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal memuat sisa stok gas.'))
  return data
}

export async function fetchStockHistory({ fromIso, toIso }) {
  let query = supabase
    .from('stock_transactions')
    .select('id, type, quantity, stock_after, unit_price, notes, created_at')
    .order('created_at', { ascending: false })
    .limit(100)

  if (fromIso) query = query.gte('created_at', fromIso)
  if (toIso) query = query.lte('created_at', toIso)

  const { data, error } = await query
  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal memuat riwayat keluar masuk gas.'))
  return data ?? []
}

export async function fetchOrders({ fromIso, toIso }) {
  let query = supabase
    .from('orders')
    .select(
      'id, customer_id, walk_in_name, quantity, unit_cost, unit_price, total_amount, amount_paid, remaining_debt, profit, payment_status, notes, transaction_date, customers(name)',
    )
    .order('transaction_date', { ascending: false })
    .limit(150)

  if (fromIso) query = query.gte('transaction_date', fromIso)
  if (toIso) query = query.lte('transaction_date', toIso)

  const { data, error } = await query
  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal memuat daftar penjualan gas.'))
  return data ?? []
}

export async function recordGasIn({ jumlah, hargaBeliSatuan, hargaJualBaru, keterangan, tanggal }) {
  const { data, error } = await supabase.rpc('rpc_record_gas_in', {
    p_quantity: jumlah,
    p_unit_buy_price: hargaBeliSatuan,
    p_new_sell_price: hargaJualBaru || null,
    p_notes: sanitizeTextFinal(keterangan) || 'Gas masuk',
    p_entry_date: toTransactionIso(tanggal),
  })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal mencatat gas masuk.'))
  return data
}

export async function recordGasSale({
  jumlah,
  hargaJualSatuan,
  nominalDibayar,
  pelangganId,
  namaPembeliUmum,
  catatan,
  tanggal,
}) {
  const { data, error } = await supabase.rpc('rpc_record_gas_sale', {
    p_quantity: jumlah,
    p_unit_sell_price: hargaJualSatuan,
    p_amount_paid: nominalDibayar,
    p_customer_id: pelangganId || null,
    p_walk_in_name: sanitizeTextFinal(namaPembeliUmum),
    p_notes: sanitizeTextFinal(catatan),
    p_transaction_date: toTransactionIso(tanggal),
  })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal mencatat penjualan gas.'))
  return data
}

export async function adjustGasStock({ jenis, jumlah, keterangan, tanggal }) {
  const { data, error } = await supabase.rpc('rpc_adjust_gas_stock', {
    p_type: jenis,
    p_quantity: jumlah,
    p_notes: sanitizeTextFinal(keterangan),
    p_entry_date: toTransactionIso(tanggal),
  })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal menyesuaikan stok gas.'))
  return data
}

export async function voidOrder({ orderId, reason = 'Salah input' }) {
  const { data, error } = await supabase.rpc('rpc_void_order', {
    p_order_id: orderId,
    p_reason: sanitizeTextFinal(reason) || 'Salah input',
  })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal membatalkan penjualan.'))
  return data
}
