import { useSearchParams } from 'react-router-dom'
import { CreditCard, Layers, TrendingUp } from 'lucide-react'
import { Badge, PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminTransactionsPanel } from '@/components/admin/transactions/AdminTransactionsPanel'
import { AdminPricingPanel } from '@/components/admin/pricing/AdminPricingPanel'
import { AdminFinancialsPanel } from '@/components/admin/financials/AdminFinancialsPanel'

type TransactionsTab = 'tagihan' | 'paket' | 'biaya-ai'

const ALLOWED_TABS: readonly TransactionsTab[] = ['tagihan', 'paket', 'biaya-ai']

const TAB_ITEMS: readonly TabItem<TransactionsTab>[] = [
  { value: 'tagihan', label: 'Tagihan', icon: <CreditCard size={15} aria-hidden="true" /> },
  { value: 'paket', label: 'Paket', icon: <Layers size={15} aria-hidden="true" /> },
  { value: 'biaya-ai', label: 'Biaya AI', icon: <TrendingUp size={15} aria-hidden="true" /> },
]

export default function AdminTransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = resolveAllowedAdminTab(searchParams.get('tab'), ALLOWED_TABS, 'tagihan')

  const handleTabChange = (nextTab: TransactionsTab) => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Transaksi & Paket"
        subtitle="Kelola tagihan Tripay, harga paket akses, kuota bulanan, serta biaya & saldo AI."
        badge={<Badge variant="purple" size="sm">Tripay Gateway</Badge>}
      />

      <Tabs
        items={TAB_ITEMS}
        value={activeTab}
        onValueChange={handleTabChange}
        variant="segmented"
        ariaLabel="Bagian Transaksi dan Paket"
      >
        <TabsPanel value="tagihan">
          {activeTab === 'tagihan' && <AdminTransactionsPanel />}
        </TabsPanel>
        <TabsPanel value="paket">
          {activeTab === 'paket' && <AdminPricingPanel />}
        </TabsPanel>
        <TabsPanel value="biaya-ai">
          {activeTab === 'biaya-ai' && <AdminFinancialsPanel />}
        </TabsPanel>
      </Tabs>
    </div>
  )
}
