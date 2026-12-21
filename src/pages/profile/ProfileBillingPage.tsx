import { useSearchParams } from 'react-router-dom'
import { Coins, Crown, Receipt } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { PageHeader, Tabs, type TabItem } from '@/components/ui'
import { BillingPlanCard } from '@/components/profile/BillingPlanCard'
import { BillingInfoGuides } from '@/components/profile/BillingInfoGuides'
import { TransactionHistoryTab } from '@/components/ledger/TransactionHistoryTab'
import { CoinHistoryTab } from '@/components/ledger/CoinHistoryTab'

type BillingTabKey = 'paket' | 'tagihan' | 'credits'

function normalizeTab(value: string | null): BillingTabKey {
  if (value === 'tagihan' || value === 'credits') return value
  return 'paket'
}

export default function ProfileBillingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = normalizeTab(searchParams.get('tab'))

  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const subscription = useAuthStore((s) => s.subscription)

  const quota = useUniversalQuotaUsage({
    userId: profile?.id ?? user?.id,
    subscription,
    includeYearInExpiry: true,
  })

  const handleTabChange = (nextTab: BillingTabKey) => {
    const next = new URLSearchParams(searchParams)
    if (nextTab === 'paket') {
      next.delete('tab')
    } else {
      next.set('tab', nextTab)
    }
    setSearchParams(next, { replace: true })
  }

  const tabs: TabItem<BillingTabKey>[] = [
    {
      value: 'paket',
      label: 'Paket & Tagihan',
      icon: <Crown className="h-3.5 w-3.5" aria-hidden="true" />,
      content: (
        <div className="flex flex-col gap-4">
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
      ),
    },
    {
      value: 'tagihan',
      label: 'Riwayat Tagihan',
      icon: <Receipt className="h-3.5 w-3.5" aria-hidden="true" />,
      content: <TransactionHistoryTab />,
    },
    {
      value: 'credits',
      label: 'AI Credits',
      icon: <Coins className="h-3.5 w-3.5" aria-hidden="true" />,
      content: <CoinHistoryTab />,
    },
  ]

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6 lg:ml-0 lg:mr-auto lg:px-8 lg:py-7">
      <PageHeader
        hideTitleOnMobile
        title="Paket Akses & Kuota AI"
        subtitle="Pantau status paket, kuota Universal AI bulanan, riwayat tagihan, dan mutasi AI Credits akunmu."
      />

      <Tabs
        items={tabs}
        value={activeTab}
        onValueChange={handleTabChange}
        variant="segmented"
        fullWidth
        ariaLabel="Tab paket akses, tagihan, dan AI Credits"
      />
    </div>
  )
}
