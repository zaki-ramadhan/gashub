import { supabase } from '@lib/supabase'
import { sanitizeTextFinal } from '@utils/sanitize'

export async function fetchCashflow({ fromIso, toIso }) {
  let query = supabase
    .from('arus_kas')
    .select('id, arah, kategori, nominal, keterangan, tanggal')
    .order('tanggal', { ascending: false })
    .limit(200)

  if (fromIso) query = query.gte('tanggal', fromIso)
  if (toIso) query = query.lte('tanggal', toIso)

  const { data, error } = await query
  if (error) throw new Error('Gagal memuat catatan arus uang.')
  return data ?? []
}

export async function recordOperationalExpense({ nominal, keterangan }) {
  const { data, error } = await supabase
    .from('arus_kas')
    .insert({
      arah: 'UANG_KELUAR',
      kategori: 'OPERASIONAL',
      nominal,
      keterangan: sanitizeTextFinal(keterangan),
    })
    .select('id')
    .single()

  if (error) throw new Error(error.message || 'Gagal mencatat pengeluaran.')
  return data
}

