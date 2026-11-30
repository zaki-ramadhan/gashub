import { useEffect } from 'react'
import { QUERY_KEYS } from '@constants/gashub'
import { queryClient } from '@lib/queryClient'
import { isSupabaseConfigured, supabase } from '@lib/supabase'

const REALTIME_TABLES = [
  { table: 'inventori_gas', keys: [QUERY_KEYS.INVENTORI] },
  { table: 'transaksi_stok', keys: [QUERY_KEYS.STOK_RIWAYAT] },
  { table: 'pesanan', keys: [QUERY_KEYS.PESANAN, QUERY_KEYS.PELANGGAN] },
  { table: 'pelanggan', keys: [QUERY_KEYS.PELANGGAN] },
  { table: 'pembayaran_hutang', keys: [QUERY_KEYS.PELANGGAN, QUERY_KEYS.PESANAN] },
  { table: 'arus_kas', keys: [QUERY_KEYS.ARUS_KAS] },
]

export function useRealtimeSync(enabled = true) {
  useEffect(() => {
    if (!enabled || !isSupabaseConfigured || !supabase) return undefined

    const channel = supabase.channel('gashub-realtime-sync')

    REALTIME_TABLES.forEach(({ table, keys }) => {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          keys.forEach((queryKey) => {
            queryClient.invalidateQueries({ queryKey })
          })
        },
      )
    })

    channel.subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [enabled])
}

