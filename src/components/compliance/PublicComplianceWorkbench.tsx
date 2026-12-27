// src/components/compliance/PublicComplianceWorkbench.tsx
// Two-tab PLG entry workbench mounted at `/` without mandatory login (T1.3 / T1.5).

import { useState } from 'react'
import { FlaskConical, ShieldCheck } from 'lucide-react'
import { Badge, Card, Tabs, TabsPanel } from '@/components/ui'
import { ComplianceInciTab } from './ComplianceInciTab'
import { ComplianceScriptTab } from './ComplianceScriptTab'

export function PublicComplianceWorkbench() {
  const [activeTab, setActiveTab] = useState<'script' | 'inci'>('script')

  return (
    <section id="alat-gratis" className="py-8 sm:py-10 lg:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Card className="space-y-5 p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                Alat Gratis Tanpa Login (3x/Hari)
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Pemeriksaan deterministik berbasis 116 aturan regulasi PerBPOM, TikTok Shop AHR/CHR,
                dan klaim halal BPJPH — langsung di browser.
              </p>
            </div>
            <Badge variant="brand" size="sm">
              Lapis 0 • Rp 0 AI
            </Badge>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as 'script' | 'inci')}
            fullWidth
            ariaLabel="Pilih alat pemeriksaan gratis"
            items={[
              {
                value: 'script',
                label: (
                  <>
                    <span className="sm:hidden">Skrip AHR/BPOM</span>
                    <span className="hidden sm:inline">Cek Skrip Anti-AHR/BPOM</span>
                  </>
                ),
                icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
              },
              {
                value: 'inci',
                label: (
                  <>
                    <span className="sm:hidden">Bahan INCI</span>
                    <span className="hidden sm:inline">Cek Bentrok Bahan INCI</span>
                  </>
                ),
                icon: <FlaskConical className="h-4 w-4" aria-hidden="true" />,
              },
            ]}
          >
            <TabsPanel value="script" className="mt-4">
              <ComplianceScriptTab />
            </TabsPanel>
            <TabsPanel value="inci" className="mt-4">
              <ComplianceInciTab />
            </TabsPanel>
          </Tabs>
        </Card>
      </div>
    </section>
  )
}
