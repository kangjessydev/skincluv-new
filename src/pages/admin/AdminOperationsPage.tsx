import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Cpu, FileText, Inbox, Settings, TrendingUp } from 'lucide-react'
import { Button, PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminContactInboxPanel } from '@/components/admin/inbox/AdminContactInboxPanel'
import { AdminFinancialsPanel } from '@/components/admin/financials/AdminFinancialsPanel'
import { AdminModelsPanel } from '@/components/admin/models/AdminModelsPanel'
import { AdminPromptsPanel } from '@/components/admin/prompts/AdminPromptsPanel'

type OperationsTab = 'pesan-cs' | 'biaya-ai' | 'pengaturan'
type ConfigSubView = 'model' | 'prompt'

function AdminConfigBridgePanel() {
  const [subView, setSubView] = useState<ConfigSubView>('model')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={subView === 'model' ? 'primary' : 'outline'}
          onClick={() => setSubView('model')}
          iconLeft={<Cpu size={14} aria-hidden="true" />}
        >
          Model &amp; Key
        </Button>
        <Button
          size="sm"
          variant={subView === 'prompt' ? 'primary' : 'outline'}
          onClick={() => setSubView('prompt')}
          iconLeft={<FileText size={14} aria-hidden="true" />}
        >
          Prompt
        </Button>
      </div>
      {subView === 'model' ? <AdminModelsPanel /> : <AdminPromptsPanel />}
    </div>
  )
}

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
        label: 'Pengaturan',
        icon: <Settings size={15} aria-hidden="true" />,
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
        subtitle="Tangani tiket masuk pelanggan, pantau biaya AI, dan kelola kunci API sistem sesuai hak akses."
      />

      {tabItems.length === 1 ? (
        activeTab === 'pesan-cs' && permissions.canSeeUsers ? (
          <AdminContactInboxPanel />
        ) : activeTab === 'pengaturan' && permissions.canSeeConfig ? (
          <AdminConfigBridgePanel />
        ) : null
      ) : (
        <Tabs
          items={tabItems}
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          ariaLabel="Bagian Pesan CS, Biaya AI, dan Pengaturan Sistem"
        >
          {permissions.canSeeUsers && (
            <TabsPanel value="pesan-cs">
              {activeTab === 'pesan-cs' && <AdminContactInboxPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeBusiness && (
            <TabsPanel value="biaya-ai">
              {activeTab === 'biaya-ai' && <AdminFinancialsPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeConfig && (
            <TabsPanel value="pengaturan">
              {activeTab === 'pengaturan' && <AdminConfigBridgePanel />}
            </TabsPanel>
          )}
        </Tabs>
      )}
    </div>
  )
}
