import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminPricing } from '@/hooks/useAdminPricing'
import type { AdminTier } from './types'
import { SubscriptionTiersTable } from './SubscriptionTiersTable'
import { TierQuotasTable } from './TierQuotasTable'
import { TierBulletsModal } from './TierBulletsModal'

export function AdminPricingPanel() {
  const {
    tiers,
    isLoading,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    commitTierUpdate,
    commitTierQuotas,
    commitBulletPoints,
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">
            Paket Akses, Promo &amp; Kuota Sintesis
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Atur harga tagih aktual Tripay, batas tanggal promo, kuota Tulis Ulang AI bulanan, dan
            batas SKU Widget Brand.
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

      <TierQuotasTable tiers={tiers} onCommitQuotas={commitTierQuotas} />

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
