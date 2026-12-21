import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Cpu, FileText, Inbox } from 'lucide-react'
import { PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminModelsPanel } from '@/components/admin/models/AdminModelsPanel'
import { AdminPromptsPanel } from '@/components/admin/prompts/AdminPromptsPanel'
import { AdminContactInboxPanel } from '@/components/admin/inbox/AdminContactInboxPanel'

type SettingsTab = 'model' | 'prompt' | 'pesan-cs'

export default function AdminSettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  const tabItems = useMemo(() => {
    const items: TabItem<SettingsTab>[] = []
    if (permissions.canSeeConfig) {
      items.push(
        { value: 'model', label: 'Model & Key', icon: <Cpu size={15} aria-hidden="true" /> },
        { value: 'prompt', label: 'Prompt', icon: <FileText size={15} aria-hidden="true" /> }
      )
    }
    if (permissions.canSeeUsers) {
      items.push({
        value: 'pesan-cs',
        label: 'Pesan CS',
        icon: <Inbox size={15} aria-hidden="true" />,
      })
    }
    return items
  }, [permissions.canSeeConfig, permissions.canSeeUsers])

  const allowedTabs = useMemo(() => tabItems.map((item) => item.value), [tabItems])
  const fallbackTab: SettingsTab = allowedTabs[0] ?? 'pesan-cs'
  const activeTab = resolveAllowedAdminTab(searchParams.get('tab'), allowedTabs, fallbackTab)

  const handleTabChange = (nextTab: SettingsTab) => {
    if (!allowedTabs.includes(nextTab)) return
    const next = new URLSearchParams(searchParams)
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  if (tabItems.length === 0) return null

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Pengaturan AI & Pesan CS"
        subtitle="Kelola model AI, instruksi prompt, dan pesan masuk pelanggan sesuai hak akses peran Anda."
      />

      {tabItems.length === 1 ? (
        activeTab === 'pesan-cs' && permissions.canSeeUsers ? (
          <AdminContactInboxPanel />
        ) : null
      ) : (
        <Tabs
          items={tabItems}
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          ariaLabel="Bagian Pengaturan AI dan Pesan CS"
        >
          {permissions.canSeeConfig && (
            <>
              <TabsPanel value="model">
                {activeTab === 'model' && <AdminModelsPanel />}
              </TabsPanel>
              <TabsPanel value="prompt">
                {activeTab === 'prompt' && <AdminPromptsPanel />}
              </TabsPanel>
            </>
          )}
          {permissions.canSeeUsers && (
            <TabsPanel value="pesan-cs">
              {activeTab === 'pesan-cs' && <AdminContactInboxPanel />}
            </TabsPanel>
          )}
        </Tabs>
      )}
    </div>
  )
}
