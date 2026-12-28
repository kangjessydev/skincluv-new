import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CreditCard, Layers, Users } from 'lucide-react'
import { Badge, PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminTransactionsPanel } from '@/components/admin/transactions/AdminTransactionsPanel'
import { AdminUsersPanel } from '@/components/admin/users/AdminUsersPanel'
import { AdminPricingPanel } from '@/components/admin/pricing/AdminPricingPanel'

type BillingTab = 'tagihan' | 'pelanggan' | 'paket'

export default function AdminBillingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  const tabItems = useMemo(() => {
    const items: TabItem<BillingTab>[] = []
    if (permissions.canSeeBusiness) {
      items.push({
        value: 'tagihan',
        label: 'Tagihan',
        icon: <CreditCard size={15} aria-hidden="true" />,
      })
    }
    if (permissions.canSeeUsers) {
      items.push({
        value: 'pelanggan',
        label: 'Pelanggan',
        icon: <Users size={15} aria-hidden="true" />,
      })
    }
    if (permissions.canSeeBusiness) {
      items.push({
        value: 'paket',
        label: 'Paket',
        icon: <Layers size={15} aria-hidden="true" />,
      })
    }
    return items
  }, [permissions.canSeeBusiness, permissions.canSeeUsers])

  const allowedTabs = useMemo(() => tabItems.map((item) => item.value), [tabItems])
  const fallbackTab: BillingTab = allowedTabs[0] ?? 'pelanggan'
  const activeTab = resolveAllowedAdminTab(searchParams.get('tab'), allowedTabs, fallbackTab)

  const handleTabChange = (nextTab: BillingTab) => {
    if (!allowedTabs.includes(nextTab)) return
    const next = new URLSearchParams(searchParams)
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  if (tabItems.length === 0) return null

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Pelanggan & Tagihan"
        subtitle={
          permissions.canSeeBusiness
            ? 'Kelola tagihan Tripay, direktori pelanggan aktif, dan konfigurasi paket akses Sintesis.'
            : 'Pantau direktori pelanggan dan ringkasan status paket secara aman untuk tim CS.'
        }
        badge={
          permissions.canSeeBusiness ? (
            <Badge variant="purple" size="sm">
              Tripay Gateway
            </Badge>
          ) : undefined
        }
      />

      {tabItems.length === 1 ? (
        activeTab === 'pelanggan' && permissions.canSeeUsers ? (
          <AdminUsersPanel />
        ) : null
      ) : (
        <Tabs
          items={tabItems}
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          ariaLabel="Bagian Pelanggan dan Tagihan"
        >
          {permissions.canSeeBusiness && (
            <TabsPanel value="tagihan">
              {activeTab === 'tagihan' && <AdminTransactionsPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeUsers && (
            <TabsPanel value="pelanggan">
              {activeTab === 'pelanggan' && <AdminUsersPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeBusiness && (
            <TabsPanel value="paket">
              {activeTab === 'paket' && <AdminPricingPanel />}
            </TabsPanel>
          )}
        </Tabs>
      )}
    </div>
  )
}
