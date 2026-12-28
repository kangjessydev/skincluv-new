import { useSearchParams } from 'react-router-dom'
import { BookOpen, ShieldCheck } from 'lucide-react'
import { PageHeader, Tabs, TabsPanel, type TabItem } from '@/components/ui'
import { resolveAllowedAdminTab } from '@/components/admin/adminNavConfig'
import { AdminComplianceRulesPanel } from '@/components/admin/compliance-rules/AdminComplianceRulesPanel'
import { AdminKnowledgeBasePanel } from '@/components/admin/knowledge-base/AdminKnowledgeBasePanel'

type ComplianceTab = 'aturan' | 'bahan'

const ALLOWED_TABS: readonly ComplianceTab[] = ['aturan', 'bahan']

const TAB_ITEMS: readonly TabItem<ComplianceTab>[] = [
  {
    value: 'aturan',
    label: 'Aturan Kepatuhan',
    icon: <ShieldCheck size={15} aria-hidden="true" />,
  },
  {
    value: 'bahan',
    label: 'Bahan AI',
    icon: <BookOpen size={15} aria-hidden="true" />,
  },
]

export default function AdminCompliancePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = resolveAllowedAdminTab(searchParams.get('tab'), ALLOWED_TABS, 'aturan')

  const handleTabChange = (nextTab: ComplianceTab) => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', nextTab)
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Kepatuhan & Bahan"
        subtitle="Kelola aturan pre-check Anti-AHR, PerBPOM, Halal, serta kamus interaksi bahan aktif deterministik."
      />

      <Tabs
        items={TAB_ITEMS}
        value={activeTab}
        onValueChange={handleTabChange}
        variant="segmented"
        ariaLabel="Bagian Kepatuhan dan Kamus Bahan"
      >
        <TabsPanel value="aturan">
          {activeTab === 'aturan' && <AdminComplianceRulesPanel />}
        </TabsPanel>
        <TabsPanel value="bahan">
          {activeTab === 'bahan' && <AdminKnowledgeBasePanel />}
        </TabsPanel>
      </Tabs>
    </div>
  )
}
