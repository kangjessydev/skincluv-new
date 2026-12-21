// src/pages/app/ProfilePage.tsx
// Hub Pengaturan & Akun terpusat (100% Cluv Micro-Framework)

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { getSkinTypeLabel } from '@/utils/skinProfileOptions'
import type { Profile } from '@/types/database'
import { Alert, PageHeader } from '@/components/ui'
import { ProfileIdentityCard } from '@/components/profile/ProfileIdentityCard'
import { ProfileNavigationHub } from '@/components/profile/ProfileNavigationHub'
import { ProfileAccountEditSheet } from '@/components/profile/ProfileAccountEditSheet'

const ADMIN_ROLES = [
  'super_admin',
  'tech_lead',
  'business_lead',
  'support_agent',
  'clinical_reviewer',
  'admin',
]

export default function ProfilePage() {
  const navigate = useNavigate()
  const {
    user,
    profile,
    activeSkinProfile,
    subscription,
    coinBalance,
    isAdmin,
    userRoles,
    setProfile,
    reset,
  } = useAuthStore()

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

  const canAccessAdmin = isAdmin || userRoles.some((r) => ADMIN_ROLES.includes(r))
  const skinTypeLabel = getSkinTypeLabel(activeSkinProfile?.skin_type, { short: true })
  const concernsCount = activeSkinProfile?.skin_concerns?.length || 0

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

  const handleProfileUpdated = (updated: Profile, missionCompleted: boolean) => {
    setProfile(updated)
    setAccountNotice(
      missionCompleted
        ? 'Identitas akun diperbarui! Misi Profil Lengkap telah tercatat.'
        : 'Identitas akun berhasil diperbarui.'
    )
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
        subtitle="Pusat kendali akun, keanggotaan, preferensi kulit, dan privasi datamu."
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
            coinBalanceValue={coinBalance?.balance ?? 0}
            isPro={quota.isPro}
            isGlow={quota.isGlow}
            isFree={quota.isFree}
            tierLabel={quota.tierLabel}
            quotaLoading={quota.loading}
            quotaError={quota.error}
            isUnlimited={quota.isUnlimited}
            hasQuotaData={quota.hasQuotaData}
            usedPercent={quota.usedPercent}
            remainingPercent={quota.remainingPercent}
            expiryDateStr={quota.expiryDateStr}
            onOpenPricing={() => navigate('/paket')}
            onOpenBilling={() => navigate('/profile/billing')}
            onOpenEditAccount={() => setIsEditAccountOpen(true)}
            onRetryQuota={() => void quota.reload()}
          />

          <div className="lg:hidden">
            <ProfileNavigationHub
              skinTypeLabel={skinTypeLabel}
              concernsCount={concernsCount}
              canAccessAdmin={canAccessAdmin}
              signingOut={signingOut}
              onSignOut={() => void handleSignOut()}
            />
          </div>
        </div>

        <div className="hidden lg:block">
          <ProfileNavigationHub
            skinTypeLabel={skinTypeLabel}
            concernsCount={concernsCount}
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
