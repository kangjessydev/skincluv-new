// src/pages/profile/ProfileBillingPage.tsx
// Sub-page Paket Akses, Kuota Universal AI & Riwayat Tagihan (<= 60 baris)

import { useAuthStore } from '@/store/authStore'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { BillingPlanCard } from '@/components/profile/BillingPlanCard'
import { BillingInfoGuides } from '@/components/profile/BillingInfoGuides'

export default function ProfileBillingPage() {
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const subscription = useAuthStore((s) => s.subscription)

  const quota = useUniversalQuotaUsage({
    userId: profile?.id ?? user?.id,
    subscription,
    includeYearInExpiry: true,
  })

  return (
    <div className="cluv-canvas-focused cluv-animate-fade">
      <div className="cluv-hide-mobile cluv-mb-6">
        <h1 className="cluv-title-page">Paket Akses &amp; Kuota AI</h1>
        <p className="cluv-caption cluv-text-muted">
          Pantau status paket, kuota Universal AI bulanan, dan riwayat tagihan akunmu.
        </p>
      </div>

      <div className="cluv-flex-col cluv-gap-4">
        <BillingPlanCard
          isPro={quota.isPro}
          isGlow={quota.isGlow}
          isFree={quota.isFree}
          tierLabel={quota.tierLabel}
          loading={quota.loading}
          error={quota.error}
          isUnlimited={quota.isUnlimited}
          hasQuotaData={quota.hasQuotaData}
          usedPercent={quota.usedPercent}
          remainingPercent={quota.remainingPercent}
          expiryDateStr={quota.expiryDateStr}
          onRetry={() => void quota.reload()}
        />

        <BillingInfoGuides isPro={quota.isPro} />
      </div>
    </div>
  )
}
