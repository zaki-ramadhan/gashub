import { useMemo, useState } from 'react'
import { PageSkeleton } from '@components/feedback/PageSkeleton'
import { StateMessage } from '@components/feedback/StateMessage'
import { Button } from '@components/ui/Button'
import { QUERY_KEYS } from '@constants/gashub'
import { CashflowTabView } from '@features/cashflow/CashflowTabView'
import { ExpenseModal } from '@features/cashflow/ExpenseModal'
import { CustomerFormModal } from '@features/customers/CustomerFormModal'
import { CustomerTabView } from '@features/customers/CustomerTabView'
import { PayDebtModal } from '@features/customers/PayDebtModal'
import { GasInModal } from '@features/stock/GasInModal'
import { GasSaleModal } from '@features/stock/GasSaleModal'
import { StockAdjustModal } from '@features/stock/StockAdjustModal'
import { StockTabView } from '@features/stock/StockTabView'
import { SummaryCards } from '@features/summary/SummaryCards'
import { usePeriodRange } from '@features/summary/usePeriodRange'
import { useRealtimeSync } from '@hooks/useRealtimeSync'
import { signOutUser } from '@services/authService'
import { fetchCashflow } from '@services/cashflowService'
import { fetchCustomers } from '@services/customerService'
import { fetchInventory, fetchOrders, fetchStockHistory } from '@services/stockService'
import { AddCircleIcon } from '@solar-icons/react/linear/add-circle'
import { BoxIcon } from '@solar-icons/react/linear/box'
import { Logout2Icon } from '@solar-icons/react/linear/logout-2'
import { WalletMoneyIcon } from '@solar-icons/react/linear/wallet-money'
import { useQuery } from '@tanstack/react-query'

const TABS = [
  { id: 'stock', label: 'Transaksi & Stok' },
  { id: 'customers', label: 'Pelanggan & Hutang' },
  { id: 'cashflow', label: 'Arus Uang' },
]

export function DashboardView() {
  useRealtimeSync(true)
  const periodState = usePeriodRange()
  const [activeTab, setActiveTab] = useState('stock')
  const [activeModal, setActiveModal] = useState(null)

  const inventoryQuery = useQuery({
    queryKey: QUERY_KEYS.INVENTORI,
    queryFn: fetchInventory,
  })

  const ordersQuery = useQuery({
    queryKey: [...QUERY_KEYS.PESANAN, periodState.fromIso, periodState.toIso],
    queryFn: () => fetchOrders({ fromIso: periodState.fromIso, toIso: periodState.toIso }),
  })

  const stockHistoryQuery = useQuery({
    queryKey: [...QUERY_KEYS.STOK_RIWAYAT, periodState.fromIso, periodState.toIso],
    queryFn: () => fetchStockHistory({ fromIso: periodState.fromIso, toIso: periodState.toIso }),
  })

  const customersQuery = useQuery({
    queryKey: QUERY_KEYS.PELANGGAN,
    queryFn: fetchCustomers,
  })

  const cashflowQuery = useQuery({
    queryKey: [...QUERY_KEYS.ARUS_KAS, periodState.fromIso, periodState.toIso],
    queryFn: () => fetchCashflow({ fromIso: periodState.fromIso, toIso: periodState.toIso }),
  })

  const unpaidOrders = useMemo(
    () => (ordersQuery.data ?? []).filter((o) => Number(o.sisa_hutang) > 0),
    [ordersQuery.data],
  )

  const isInitialLoading = inventoryQuery.isLoading && customersQuery.isLoading

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-medium text-zinc-900">GasHub</h1>
            <p className="text-base text-zinc-700">Catatan Stok, Pelanggan, dan Uang Usaha Gas</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => signOutUser()}>
            <Logout2Icon size={16} />
            Keluar
          </Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setActiveModal('sale')}>
            <AddCircleIcon size={18} />
            Jual Gas
          </Button>
          <Button variant="secondary" onClick={() => setActiveModal('in')}>
            <BoxIcon size={18} />
            Gas Masuk
          </Button>
          <Button variant="secondary" onClick={() => setActiveModal('debt')}>
            <WalletMoneyIcon size={18} />
            Bayar Hutang
          </Button>
        </div>

        {isInitialLoading ? (
          <PageSkeleton rows={5} />
        ) : inventoryQuery.isError ? (
          <StateMessage
            tone="error"
            title="Gagal Memuat Dasbor"
            subtitle={inventoryQuery.error?.message || 'Periksa koneksi internet Anda lalu coba lagi.'}
            actionLabel="Muat Ulang"
            onAction={() => {
              inventoryQuery.refetch()
              ordersQuery.refetch()
              customersQuery.refetch()
              cashflowQuery.refetch()
            }}
          />
        ) : (
          <>
            <SummaryCards
              inventory={inventoryQuery.data}
              orders={ordersQuery.data}
              cashflow={cashflowQuery.data}
              customers={customersQuery.data}
              periodState={periodState}
            />

            <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-2">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3.5 py-2 text-base font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-zinc-900 text-white'
                        : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {activeTab === 'stock' && (
              <StockTabView
                orders={ordersQuery.data}
                stockHistory={stockHistoryQuery.data}
                isLoading={ordersQuery.isLoading || stockHistoryQuery.isLoading}
                isError={ordersQuery.isError || stockHistoryQuery.isError}
                errorMessage={ordersQuery.error?.message || stockHistoryQuery.error?.message}
                onRetry={() => {
                  ordersQuery.refetch()
                  stockHistoryQuery.refetch()
                }}
                onOpenAdjust={() => setActiveModal('adjust')}
              />
            )}

            {activeTab === 'customers' && (
              <CustomerTabView
                customers={customersQuery.data}
                isLoading={customersQuery.isLoading}
                isError={customersQuery.isError}
                errorMessage={customersQuery.error?.message}
                onRetry={() => customersQuery.refetch()}
                onAddCustomer={() => setActiveModal('customer')}
                onPayDebt={() => setActiveModal('debt')}
              />
            )}

            {activeTab === 'cashflow' && (
              <CashflowTabView
                cashflow={cashflowQuery.data}
                isLoading={cashflowQuery.isLoading}
                isError={cashflowQuery.isError}
                errorMessage={cashflowQuery.error?.message}
                onRetry={() => cashflowQuery.refetch()}
                onOpenExpense={() => setActiveModal('expense')}
              />
            )}
          </>
        )}
      </main>

      <GasSaleModal
        isOpen={activeModal === 'sale'}
        onClose={() => setActiveModal(null)}
        inventory={inventoryQuery.data}
        customers={customersQuery.data}
      />
      <GasInModal
        isOpen={activeModal === 'in'}
        onClose={() => setActiveModal(null)}
        inventory={inventoryQuery.data}
      />
      <StockAdjustModal
        isOpen={activeModal === 'adjust'}
        onClose={() => setActiveModal(null)}
        inventory={inventoryQuery.data}
      />
      <CustomerFormModal
        isOpen={activeModal === 'customer'}
        onClose={() => setActiveModal(null)}
      />
      <PayDebtModal
        isOpen={activeModal === 'debt'}
        onClose={() => setActiveModal(null)}
        unpaidOrders={unpaidOrders}
      />
      <ExpenseModal
        isOpen={activeModal === 'expense'}
        onClose={() => setActiveModal(null)}
      />
    </div>
  )
}

