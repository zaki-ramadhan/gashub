import { supabase } from '@lib/supabase'
import { toFriendlyErrorMessage } from '@utils/errorMessages'
import { toTransactionIso } from '@utils/formatters'
import { sanitizeTextFinal } from '@utils/sanitize'

export async function fetchCashflow({ fromIso, toIso }) {
  let query = supabase
    .from('cashflow_entries')
    .select('id, direction, category, amount, notes, entry_date')
    .order('entry_date', { ascending: false })
    .limit(200)

  if (fromIso) query = query.gte('entry_date', fromIso)
  if (toIso) query = query.lte('entry_date', toIso)

  const { data, error } = await query
  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal memuat catatan arus uang.'))
  return data ?? []
}

export async function recordOperationalExpense({ nominal, keterangan, tanggal }) {
  const { data, error } = await supabase
    .from('cashflow_entries')
    .insert({
      direction: 'CASH_OUT',
      category: 'OPERATIONAL',
      amount: nominal,
      notes: sanitizeTextFinal(keterangan),
      entry_date: toTransactionIso(tanggal),
    })
    .select('id')
    .single()

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal mencatat pengeluaran.'))
  return data
}

export async function deleteOperationalExpense(entryId) {
  const { error } = await supabase
    .from('cashflow_entries')
    .delete()
    .eq('id', entryId)
    .eq('category', 'OPERATIONAL')

  if (error) throw new Error(toFriendlyErrorMessage(error, 'Gagal menghapus pengeluaran.'))
}
