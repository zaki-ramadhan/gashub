import { useMemo } from 'react'
import { QUERY_KEYS } from '@constants/gashub'
import { useRealtimeSync } from '@hooks/useRealtimeSync'
import { fetchCashflow } from '@services/cashflowService'
import { fetchCustomers } from '@services/customerService'
import { fetchInventory, fetchOrders, fetchStockHistory } from '@services/stockService'
import { useQuery } from '@tanstack/react-query'

export function useDashboardData({ fromIso, toIso }) {
  useRealtimeSync(true)

  const inventoryQuery = useQuery({
    queryKey: QUERY_KEYS.INVENTORI,
    queryFn: fetchInventory,
  })

  const ordersQuery = useQuery({
    queryKey: [...QUERY_KEYS.PESANAN, fromIso, toIso],
    queryFn: () => fetchOrders({ fromIso, toIso }),
  })

  const stockHistoryQuery = useQuery({
    queryKey: [...QUERY_KEYS.STOK_RIWAYAT, fromIso, toIso],
    queryFn: () => fetchStockHistory({ fromIso, toIso }),
  })

  const customersQuery = useQuery({
    queryKey: QUERY_KEYS.PELANGGAN,
    queryFn: fetchCustomers,
  })

  const cashflowQuery = useQuery({
    queryKey: [...QUERY_KEYS.ARUS_KAS, fromIso, toIso],
    queryFn: () => fetchCashflow({ fromIso, toIso }),
  })

  const customersWithDebt = useMemo(
    () => (customersQuery.data ?? []).filter((c) => Number(c.total_debt) > 0),
    [customersQuery.data],
  )

  const refetchAll = () => {
    inventoryQuery.refetch()
    ordersQuery.refetch()
    stockHistoryQuery.refetch()
    customersQuery.refetch()
    cashflowQuery.refetch()
  }

  return {
    inventoryQuery,
    ordersQuery,
    stockHistoryQuery,
    customersQuery,
    cashflowQuery,
    customersWithDebt,
    isInitialLoading: inventoryQuery.isLoading && customersQuery.isLoading,
    refetchAll,
  }
}

