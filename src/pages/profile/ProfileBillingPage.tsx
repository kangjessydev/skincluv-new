// src/pages/profile/ProfileBillingPage.tsx
// Sub-page Paket Akses, Kuota Universal AI & Riwayat Tagihan (<= 60 baris)

import { useAuthStore } from '@/store/authStore'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { PageHeader } from '@/components/ui'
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
      <PageHeader
        hideTitleOnMobile
        title="Paket Akses & Kuota AI"
        subtitle="Pantau status paket, kuota Universal AI bulanan, dan riwayat tagihan akunmu."
      />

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
