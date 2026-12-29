// src/components/compliance/PublicComplianceWorkbench.tsx
// Two-tab PLG entry workbench mounted at `/` without mandatory login (T1.3 / T1.5).

import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FlaskConical, ShieldCheck } from 'lucide-react'
import { Badge, Card, Tabs, TabsPanel } from '@/components/ui'
import { ComplianceInciTab } from './ComplianceInciTab'
import { ComplianceScriptTab } from './ComplianceScriptTab'

function resolveInitialTab(search: string): 'script' | 'inci' {
  const param = new URLSearchParams(search).get('tab')?.toLowerCase()
  return param === 'inci' || param === 'bahan' ? 'inci' : 'script'
}

export function PublicComplianceWorkbench() {
  const location = useLocation()
  const [activeTab, setActiveTab] = useState<'script' | 'inci'>(() =>
    resolveInitialTab(location.search)
  )

  useEffect(() => {
    const param = new URLSearchParams(location.search).get('tab')?.toLowerCase()
    if (param === 'inci' || param === 'bahan') {
      setActiveTab('inci')
    } else if (param === 'script' || param === 'skrip') {
      setActiveTab('script')
    }
    if (location.hash === '#alat-gratis') {
      window.requestAnimationFrame(() => {
        document.getElementById('alat-gratis')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }, [location.hash, location.search])

  return (
    <section id="alat-gratis" className="py-5 sm:py-9 lg:py-11">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Card className="space-y-4 p-4 shadow-sm sm:space-y-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                Cek Gratis Tanpa Login (3x/Hari)
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Tempel skrip LIVE, caption, atau daftar bahan skincare — langsung ketahuan bagian
                mana yang berisiko dan saran kalimat amannya.
              </p>
            </div>
            <Badge variant="brand" size="sm">
              Cek Cepat Aturan BPOM, TikTok &amp; Shopee
            </Badge>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as 'script' | 'inci')}
            fullWidth
            ariaLabel="Pilih alat cek gratis"
            items={[
              {
                value: 'script',
                label: (
                  <>
                    <span className="sm:hidden">Cek Skrip</span>
                    <span className="hidden sm:inline">Cek Skrip Aman Tayang</span>
                  </>
                ),
                icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
              },
              {
                value: 'inci',
                label: (
                  <>
                    <span className="sm:hidden">Cek Bahan</span>
                    <span className="hidden sm:inline">Cek Bahan Skincare</span>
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
