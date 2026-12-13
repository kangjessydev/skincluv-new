// src/pages/app/ProfilePage.tsx
// Hub Pengaturan & Akun terpusat (100% Cluv Micro-Framework)

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearClientSessionArtifacts, useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { useUniversalQuotaUsage } from '@/hooks/useUniversalQuotaUsage'
import { getSkinTypeLabel } from '@/utils/skinProfileOptions'
import type { Profile } from '@/types/database'
import { Alert } from '@/components/ui'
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
    <div className="cluv-canvas-grid cluv-animate-fade">
      <div className="cluv-mb-4 cluv-hide-mobile">
        <h1 className="cluv-title-section cluv-m-0">Profil &amp; Pengaturan</h1>
        <p className="cluv-subtitle cluv-mt-1 cluv-m-0">
          Pusat kendali akun, keanggotaan, preferensi kulit, dan privasi datamu.
        </p>
      </div>

      {accountNotice && (
        <Alert
          variant="success"
          compact
          className="cluv-mb-4"
          onClose={() => setAccountNotice(null)}
        >
          {accountNotice}
        </Alert>
      )}

      <div className="cluv-profile-layout">
        <div className="cluv-flex-col cluv-gap-4">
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

          <div className="cluv-hide-desktop">
            <ProfileNavigationHub
              skinTypeLabel={skinTypeLabel}
              concernsCount={concernsCount}
              canAccessAdmin={canAccessAdmin}
              signingOut={signingOut}
              onSignOut={() => void handleSignOut()}
            />
          </div>
        </div>

        <div className="cluv-hide-mobile">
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
