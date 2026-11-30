import { useState } from 'react'
import { DashboardContentSkeleton } from '@components/feedback/PageSkeleton'
import { StateMessage } from '@components/feedback/StateMessage'
import { Button } from '@components/ui/Button'
import { CashflowTabView } from '@features/cashflow/CashflowTabView'
import { ExpenseModal } from '@features/cashflow/ExpenseModal'
import { CustomerFormModal } from '@features/customers/CustomerFormModal'
import { CustomerTabView } from '@features/customers/CustomerTabView'
import { PayDebtModal } from '@features/customers/PayDebtModal'
import { DashboardHeader } from '@features/dashboard/DashboardHeader'
import { useDashboardData } from '@features/dashboard/useDashboardData'
import { GasInModal } from '@features/stock/GasInModal'
import { GasSaleModal } from '@features/stock/GasSaleModal'
import { StockAdjustModal } from '@features/stock/StockAdjustModal'
import { StockTabView } from '@features/stock/StockTabView'
import { SummaryCards } from '@features/summary/SummaryCards'
import { usePeriodRange } from '@features/summary/usePeriodRange'
import { AddCircleIcon } from '@solar-icons/react/linear/add-circle'
import { BoxIcon } from '@solar-icons/react/linear/box'
import { WalletMoneyIcon } from '@solar-icons/react/linear/wallet-money'

const TABS = [
  { id: 'stock', label: 'Transaksi & Stok' },
  { id: 'customers', label: 'Pelanggan & Hutang' },
  { id: 'cashflow', label: 'Arus Uang' },
]

export function DashboardView() {
  const periodState = usePeriodRange()
  const [activeTab, setActiveTab] = useState('stock')
  const [activeModal, setActiveModal] = useState(null)
  const [debtCustomerId, setDebtCustomerId] = useState('')

  const {
    inventoryQuery,
    ordersQuery,
    stockHistoryQuery,
    customersQuery,
    cashflowQuery,
    customersWithDebt,
    isInitialLoading,
    refetchAll,
  } = useDashboardData({ fromIso: periodState.fromIso, toIso: periodState.toIso })

  const openDebtModal = (customerId = '') => {
    setDebtCustomerId(typeof customerId === 'string' ? customerId : '')
    setActiveModal('debt')
  }

  return (
    <div className="min-h-screen bg-zinc-100">
      <DashboardHeader />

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
          <Button variant="secondary" onClick={() => openDebtModal('')}>
            <WalletMoneyIcon size={18} />
            Bayar Hutang
          </Button>
        </div>

        {isInitialLoading ? (
          <DashboardContentSkeleton />
        ) : inventoryQuery.isError ? (
          <StateMessage
            tone="error"
            title="Gagal Memuat Dasbor"
            subtitle={inventoryQuery.error?.message || 'Periksa koneksi internet Anda lalu coba lagi.'}
            actionLabel="Muat Ulang"
            onAction={refetchAll}
          />
        ) : (
          <>
            <SummaryCards
              inventory={inventoryQuery.data}
              orders={ordersQuery.data}
              cashflow={cashflowQuery.data}
              customers={customersQuery.data}
              stockHistory={stockHistoryQuery.data}
              periodState={periodState}
            />

            <div className="mt-2 flex flex-wrap gap-2">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-base font-medium transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-zinc-900 text-white'
                      : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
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
                orders={ordersQuery.data}
                isLoading={customersQuery.isLoading}
                isError={customersQuery.isError}
                errorMessage={customersQuery.error?.message}
                onRetry={() => customersQuery.refetch()}
                onAddCustomer={() => setActiveModal('customer')}
                onPayDebt={(custId) => openDebtModal(custId)}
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
      <CustomerFormModal isOpen={activeModal === 'customer'} onClose={() => setActiveModal(null)} />
      <PayDebtModal
        isOpen={activeModal === 'debt'}
        onClose={() => {
          setActiveModal(null)
          setDebtCustomerId('')
        }}
        customersWithDebt={customersWithDebt}
        initialCustomerId={debtCustomerId}
      />
      <ExpenseModal isOpen={activeModal === 'expense'} onClose={() => setActiveModal(null)} />
    </div>
  )
}
