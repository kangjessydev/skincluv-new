import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Alert } from '@/components/ui'
import { useAdminPricing } from '@/hooks/useAdminPricing'
import type { AdminTier } from '@/components/admin/pricing/types'
import { SubscriptionTiersTable } from '@/components/admin/pricing/SubscriptionTiersTable'
import { FeatureCreditsTable } from '@/components/admin/pricing/FeatureCreditsTable'
import { QuotaMatrixTable } from '@/components/admin/pricing/QuotaMatrixTable'
import { TierBulletsModal } from '@/components/admin/pricing/TierBulletsModal'
import '@/styles/admin-pricing.css'

export type { AdminTier as Tier } from '@/components/admin/pricing/types'

export default function AdminPricingPage() {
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

  useEffect(() => {
    if (!editingFeaturesTier) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSavingBullets) {
        setEditingFeaturesTier(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [editingFeaturesTier, isSavingBullets])

  const handleSaveBullets = async (tier: AdminTier, bullets: string[]) => {
    setIsSavingBullets(true)
    const res = await commitBulletPoints(tier, bullets)
    setIsSavingBullets(false)
    if (res.ok) setEditingFeaturesTier(null)
    return res
  }

  return (
    <div className="admin-page-container">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-badge is-teal is-sm admin-pricing-top-badge">
            Komersial &amp; Akses Kuota
          </div>
          <h1 className="cluv-title-section cluv-m-0">
            Paket Akses, Promo &amp; Kuota AI
          </h1>
          <p className="cluv-subtitle cluv-mt-1">
            Kelola harga tagih riil Tripay, harga normal coret promosi, biaya AI Credits, dan kuota
            bulanan per paket (RFC 015 &amp; Invarian 1, 2, 18, 23).
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw
              size={14}
              className={isLoading ? 'cluv-animate-spin' : ''}
              aria-hidden="true"
            />
            <span>Segarkan Data</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="cluv-mb-4">
          <Alert variant="danger" title="Gagal Memuat Konfigurasi Harga & Kuota">
            {errorMessage}
          </Alert>
        </div>
      )}

      {feedback && (
        <div className="cluv-mb-4" role="status" aria-live="polite">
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

      <FeatureCreditsTable
        features={features}
        onCommitCreditCost={commitCreditCost}
      />

      <QuotaMatrixTable
        tiers={tiers}
        features={features}
        quotaMap={quotaMap}
        onCommitQuotaLimit={commitQuotaLimit}
      />

      <TierBulletsModal
        tier={editingFeaturesTier}
        isSaving={isSavingBullets}
        onClose={() => setEditingFeaturesTier(null)}
        onSave={handleSaveBullets}
      />
    </div>
  )
}
