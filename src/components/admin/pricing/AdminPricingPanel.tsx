import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminPricing } from '@/hooks/useAdminPricing'
import type { AdminTier } from './types'
import { SubscriptionTiersTable } from './SubscriptionTiersTable'
import { FeatureCreditsTable } from './FeatureCreditsTable'
import { QuotaMatrixTable } from './QuotaMatrixTable'
import { TierBulletsModal } from './TierBulletsModal'
import '@/styles/admin-pricing.css'

export function AdminPricingPanel() {
  const {
    tiers,
    features,
    quotaMap,
    isLoading,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    commitTierUpdate,
    commitBulletPoints,
    commitCreditCost,
    commitQuotaLimit,
  } = useAdminPricing()

  const [editingFeaturesTier, setEditingFeaturesTier] = useState<AdminTier | null>(null)
  const [isSavingBullets, setIsSavingBullets] = useState(false)

  const handleSaveBullets = async (tier: AdminTier, bullets: string[]) => {
    setIsSavingBullets(true)
    const res = await commitBulletPoints(tier, bullets)
    setIsSavingBullets(false)
    if (res.ok) setEditingFeaturesTier(null)
    return res
  }

  return (
    <div className="cluv-flex-col cluv-gap-4">
      <div className="cluv-flex cluv-items-center cluv-justify-between cluv-gap-3 cluv-flex-wrap">
        <div>
          <h2 className="cluv-title-card cluv-m-0">Paket Akses, Promo &amp; Kuota AI</h2>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Atur harga tagih aktual Tripay, harga normal coret, biaya AI Credits, dan kuota bulanan
            per paket.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadData()}
          loading={isLoading}
          iconLeft={!isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
        >
          Segarkan Data
        </Button>
      </div>

      {errorMessage && (
        <Alert variant="danger" title="Gagal Memuat Pengaturan Paket & Kuota">
          {errorMessage}
        </Alert>
      )}

      {feedback && (
        <div role="status" aria-live="polite">
          <Alert
            variant={feedback.type === 'success' ? 'success' : 'danger'}
            compact
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        </div>
      )}

      <SubscriptionTiersTable
        tiers={tiers}
        onCommitTierUpdate={commitTierUpdate}
        onOpenBulletsModal={setEditingFeaturesTier}
      />

      <FeatureCreditsTable features={features} onCommitCreditCost={commitCreditCost} />

      <QuotaMatrixTable
        tiers={tiers}
        features={features}
        quotaMap={quotaMap}
        onCommitQuotaLimit={commitQuotaLimit}
      />

      <TierBulletsModal
        tier={editingFeaturesTier}
        isSaving={isSavingBullets}
        onClose={() => {
          if (!isSavingBullets) setEditingFeaturesTier(null)
        }}
        onSave={handleSaveBullets}
      />
    </div>
  )
}
