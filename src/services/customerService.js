import { supabase } from '@lib/supabase'
import { toFriendlyErrorMessage } from '@utils/errorMessages'
import { toTransactionIso } from '@utils/formatters'
import { sanitizePhone, sanitizeTextFinal } from '@utils/sanitize'

export async function fetchCustomers() {
  const { data, error } = await supabase
    .from('customers')
    .select('id, name, phone, notes, total_debt, is_active, created_at')
    .eq('is_active', true)
    .order('total_debt', { ascending: false })
    .order('name', { ascending: true })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal memuat daftar pelanggan.'))
  return data ?? []
}

export async function createCustomer({ nama, noHp, catatan }) {
  const { data, error } = await supabase
    .from('customers')
    .insert({
      name: sanitizeTextFinal(nama),
      phone: sanitizePhone(noHp),
      notes: sanitizeTextFinal(catatan),
    })
    .select('id, name, phone, notes, total_debt')
    .single()

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal menambahkan pelanggan.'))
  return data
}

export async function updateCustomer({ id, nama, noHp, catatan }) {
  const { data, error } = await supabase
    .from('customers')
    .update({
      name: sanitizeTextFinal(nama),
      phone: sanitizePhone(noHp),
      notes: sanitizeTextFinal(catatan),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id, name, phone, notes, total_debt')
    .single()

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal memperbarui data pelanggan.'))
  return data
}

export async function softDeleteCustomer(customerId) {
  const { data, error } = await supabase.rpc('rpc_delete_customer', {
    p_customer_id: customerId,
  })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal menghapus pelanggan.'))
  return data
}

export async function fetchCustomerDetail(customerId) {
  const [ordersRes, paymentsRes] = await Promise.all([
    supabase
      .from('orders')
      .select(
        'id, quantity, total_amount, amount_paid, remaining_debt, payment_status, notes, transaction_date',
      )
      .eq('customer_id', customerId)
      .order('transaction_date', { ascending: false })
      .limit(50),
    supabase
      .from('debt_payments')
      .select('id, order_id, amount_paid, remaining_debt_after, notes, payment_date')
      .eq('customer_id', customerId)
      .order('payment_date', { ascending: false })
      .limit(50),
  ])

  if (ordersRes.error) {
    throw new Error(toFriendlyErrorMessage(ordersRes.error, 'Gagal memuat riwayat pesanan pelanggan.'))
  }
  if (paymentsRes.error) {
    throw new Error(toFriendlyErrorMessage(paymentsRes.error, 'Gagal memuat riwayat cicilan pelanggan.'))
  }

  return {
    orders: ordersRes.data ?? [],
    payments: paymentsRes.data ?? [],
  }
}

export async function payCustomerDebt({ customerId, nominalBayar, catatan, tanggal }) {
  const { data, error } = await supabase.rpc('rpc_pay_customer_debt_by_customer', {
    p_customer_id: customerId,
    p_amount_paid: nominalBayar,
    p_notes: sanitizeTextFinal(catatan),
    p_payment_date: toTransactionIso(tanggal),
  })

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal mencatat pembayaran hutang.'))
  return data
}
