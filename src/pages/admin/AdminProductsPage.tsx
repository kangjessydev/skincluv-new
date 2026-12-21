import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, Package } from 'lucide-react'
import { PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminProductsPanel } from '@/components/admin/products/AdminProductsPanel'
import { AdminKnowledgeBasePanel } from '@/components/admin/knowledge-base/AdminKnowledgeBasePanel'

type ProductsTab = 'produk' | 'bahan'

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  const tabItems = useMemo(() => {
    const items: TabItem<ProductsTab>[] = []
    if (permissions.canSeeConfig) {
      items.push({
        value: 'produk',
        label: 'Produk',
        icon: <Package size={15} aria-hidden="true" />,
      })
    }
    if (permissions.canSeeAiBrain) {
      items.push({
        value: 'bahan',
        label: 'Bahan AI',
        icon: <BookOpen size={15} aria-hidden="true" />,
      })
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
        title="Katalog Produk"
        subtitle="Kelola daftar produk rekomendasi skincare dan kamus bahan aktif sesuai peran akses Anda."
      />

      {tabItems.length === 1 ? (
        activeTab === 'produk' && permissions.canSeeConfig ? (
          <AdminProductsPanel />
        ) : permissions.canSeeAiBrain ? (
          <AdminKnowledgeBasePanel />
        ) : null
      ) : (
        <Tabs
          items={tabItems}
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          ariaLabel="Bagian Katalog Produk dan Bahan"
        >
          {permissions.canSeeConfig && (
            <TabsPanel value="produk">
              {activeTab === 'produk' && <AdminProductsPanel />}
            </TabsPanel>
          )}
          {permissions.canSeeAiBrain && (
            <TabsPanel value="bahan">
              {activeTab === 'bahan' && <AdminKnowledgeBasePanel />}
            </TabsPanel>
          )}
        </Tabs>
      )}
    </div>
  )
}
