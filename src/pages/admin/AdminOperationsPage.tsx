import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Inbox, KeyRound, TrendingUp } from 'lucide-react'
import { PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminContactInboxPanel } from '@/components/admin/inbox/AdminContactInboxPanel'
import { AdminAiCostPanel } from '@/components/admin/operations/AdminAiCostPanel'
import { AdminSystemVaultPanel } from '@/components/admin/operations/AdminSystemVaultPanel'

type OperationsTab = 'pesan-cs' | 'biaya-ai' | 'pengaturan'

export default function AdminOperationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  const tabItems = useMemo(() => {
    const items: TabItem<OperationsTab>[] = []
    if (permissions.canSeeUsers) {
      items.push({
        value: 'pesan-cs',
        label: 'Pesan CS',
        icon: <Inbox size={15} aria-hidden="true" />,
      })
    }
    if (permissions.canSeeBusiness) {
      items.push({
        value: 'biaya-ai',
        label: 'Biaya AI',
        icon: <TrendingUp size={15} aria-hidden="true" />,
      })
    }
    if (permissions.canSeeConfig) {
      items.push({
        value: 'pengaturan',
        label: 'Kunci API & Sistem',
        icon: <KeyRound size={15} aria-hidden="true" />,
      })
    }
    return items
  }, [permissions.canSeeUsers, permissions.canSeeBusiness, permissions.canSeeConfig])

  const allowedTabs = useMemo(() => tabItems.map((item) => item.value), [tabItems])
  const fallbackTab: OperationsTab = allowedTabs[0] ?? 'pesan-cs'
  const activeTab = resolveAllowedAdminTab(searchParams.get('tab'), allowedTabs, fallbackTab)

  const handleTabChange = (nextTab: OperationsTab) => {
    if (!allowedTabs.includes(nextTab)) return
    const next = new URLSearchParams(searchParams)
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  if (tabItems.length === 0) return null

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Pesan CS & Sistem"
        subtitle="Tangani tiket masuk pelanggan, pantau biaya & batas harian AI, serta kelola Kunci API Vault."
      />

      {tabItems.length === 1 ? (
        activeTab === 'pesan-cs' && permissions.canSeeUsers ? (
          <AdminContactInboxPanel />
        ) : activeTab === 'pengaturan' && permissions.canSeeConfig ? (
          <AdminSystemVaultPanel />
        ) : null
      ) : (
        <Tabs
          items={tabItems}
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          ariaLabel="Bagian Pesan CS, Biaya AI, dan Kunci API Sistem"
        >
          {permissions.canSeeUsers && (
            <TabsPanel value="pesan-cs">
              {activeTab === 'pesan-cs' && <AdminContactInboxPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeBusiness && (
            <TabsPanel value="biaya-ai">
              {activeTab === 'biaya-ai' && <AdminAiCostPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeConfig && (
            <TabsPanel value="pengaturan">
              {activeTab === 'pengaturan' && <AdminSystemVaultPanel />}
            </TabsPanel>
          )}
        </Tabs>
      )}
    </div>
  )
}
