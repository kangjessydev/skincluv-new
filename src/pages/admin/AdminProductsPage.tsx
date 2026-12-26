import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, LayoutGrid, ShieldCheck } from 'lucide-react'
import { PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminBrandWidgetsPanel } from '@/components/admin/brand-widgets/AdminBrandWidgetsPanel'
import { AdminComplianceRulesPanel } from '@/components/admin/compliance-rules/AdminComplianceRulesPanel'
import { AdminKnowledgeBasePanel } from '@/components/admin/knowledge-base/AdminKnowledgeBasePanel'

type ProductsTab = 'widget' | 'bahan' | 'aturan'

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  const tabItems = useMemo(() => {
    const items: TabItem<ProductsTab>[] = []
    if (permissions.canSeeConfig) {
      items.push({
        value: 'widget',
        label: 'Widget Brand',
        icon: <LayoutGrid size={15} aria-hidden="true" />,
      })
    }
    if (permissions.canSeeAiBrain) {
      items.push(
        {
          value: 'bahan',
          label: 'Bahan AI',
          icon: <BookOpen size={15} aria-hidden="true" />,
        },
        {
          value: 'aturan',
          label: 'Aturan Kepatuhan',
          icon: <ShieldCheck size={15} aria-hidden="true" />,
        }
      )
    }
    return items
  }, [permissions.canSeeConfig, permissions.canSeeAiBrain])

  const allowedTabs = useMemo(() => tabItems.map((item) => item.value), [tabItems])
  const fallbackTab: ProductsTab = allowedTabs[0] ?? 'bahan'
  const activeTab = resolveAllowedAdminTab(searchParams.get('tab'), allowedTabs, fallbackTab)

  const handleTabChange = (nextTab: ProductsTab) => {
    if (!allowedTabs.includes(nextTab)) return
    const next = new URLSearchParams(searchParams)
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  if (tabItems.length === 0) return null

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Katalog & Kepatuhan"
        subtitle="Moderasi Widget Brand (/w/:brandSlug), kamus bahan aktif, dan aturan kepatuhan BPOM/AHR."
      />

      {tabItems.length === 1 ? (
        activeTab === 'widget' && permissions.canSeeConfig ? (
          <AdminBrandWidgetsPanel />
        ) : permissions.canSeeAiBrain ? (
          <AdminKnowledgeBasePanel />
        ) : null
      ) : (
        <Tabs
          items={tabItems}
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          ariaLabel="Bagian Widget Brand, Kamus Bahan, dan Aturan Kepatuhan"
        >
          {permissions.canSeeConfig && (
            <TabsPanel value="widget">
              {activeTab === 'widget' && <AdminBrandWidgetsPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeAiBrain && (
            <>
              <TabsPanel value="bahan">
                {activeTab === 'bahan' && <AdminKnowledgeBasePanel />}
              </TabsPanel>
              <TabsPanel value="aturan">
                {activeTab === 'aturan' && <AdminComplianceRulesPanel />}
              </TabsPanel>
            </>
          )}
        </Tabs>
      )}
    </div>
  )
}
