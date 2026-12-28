// src/pages/app/ProfilePage.tsx
// Hub Pengaturan & Akun Skincluv Sintesis (Paket Comply/Brand Suite, Kuota Rewrite AI & Privasi UU PDP).

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { hasStaffRole } from '@/components/layout/appLayoutNav'
import type { Profile } from '@/types/database'
import { Alert, PageHeader } from '@/components/ui'
import { ProfileIdentityCard } from '@/components/profile/ProfileIdentityCard'
import { ProfileNavigationHub } from '@/components/profile/ProfileNavigationHub'
import { ProfileAccountEditSheet } from '@/components/profile/ProfileAccountEditSheet'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, profile, subscription, isAdmin, userRoles, setProfile, reset } = useAuthStore()

  const [isEditAccountOpen, setIsEditAccountOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [accountNotice, setAccountNotice] = useState<string | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
    }
  }, [])

  const quota = useUniversalQuotaUsage({
    userId: profile?.id ?? user?.id,
    subscription,
  })

  const canAccessAdmin = hasStaffRole(isAdmin, userRoles)

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Signout error:', err)
    } finally {
      reset()
      await clearClientSessionArtifacts()
      navigate('/login', { replace: true })
    }
  }

  const handleProfileUpdated = (updated: Profile) => {
    setProfile(updated)
    setAccountNotice('Identitas akun berhasil diperbarui.')
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setAccountNotice(null)
    }, 5000)
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        title="Profil & Pengaturan"
        subtitle="Pusat kendali akun, status paket akses, kuota Tulis Ulang AI, dan privasi datamu."
      />

      {accountNotice && (
        <Alert variant="success" compact onClose={() => setAccountNotice(null)}>
          {accountNotice}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-4">
          <ProfileIdentityCard
            fullName={profile?.full_name}
            username={profile?.username}
            email={user?.email}
            planMeta={quota.planMeta}
            quotaLoading={quota.loading}
            quotaError={quota.error}
            hasQuotaData={quota.hasQuotaData}
            usedCount={quota.usedCount}
            limitCount={quota.limitCount}
            remainingCount={quota.remainingCount}
            usedPercent={quota.usedPercent}
            expiryDateStr={quota.expiryDateStr}
            onOpenPricing={() => navigate('/paket')}
            onOpenBilling={() => navigate('/profile/billing')}
            onOpenEditAccount={() => setIsEditAccountOpen(true)}
            onRetryQuota={() => void quota.reload()}
          />

          <div className="lg:hidden">
            <ProfileNavigationHub
              planBadgeLabel={quota.tierBadge}
              canAccessAdmin={canAccessAdmin}
              signingOut={signingOut}
              onSignOut={() => void handleSignOut()}
            />
          </div>
        </div>

        <div className="hidden lg:block">
          <ProfileNavigationHub
            planBadgeLabel={quota.tierBadge}
            canAccessAdmin={canAccessAdmin}
            signingOut={signingOut}
            onSignOut={() => void handleSignOut()}
          />
        </div>
      </div>

      <ProfileAccountEditSheet
        isOpen={isEditAccountOpen}
        userId={profile?.id ?? user?.id}
        initialFullName={profile?.full_name}
        initialUsername={profile?.username}
        onClose={() => setIsEditAccountOpen(false)}
        onProfileUpdated={handleProfileUpdated}
      />
    </div>
  )
}
