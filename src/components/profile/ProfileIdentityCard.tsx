// src/components/profile/ProfileIdentityCard.tsx
// Kartu identitas pengguna & saldo AI Credits + meter Universal AI untuk tampilan Mobile & Desktop.

import { Crown, Pencil, Zap } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { ProfileQuotaMeter } from './ProfileQuotaMeter'

interface ProfileIdentityCardProps {
  fullName: string | null | undefined
  username: string | null | undefined
  email: string | null | undefined
  coinBalanceValue: number
  isPro: boolean
  isGlow: boolean
  isFree: boolean
  tierLabel: string
  quotaLoading: boolean
  quotaError: string | null
  isUnlimited: boolean
  hasQuotaData: boolean
  usedPercent: number
  remainingPercent: number
  expiryDateStr: string
  onOpenPricing: () => void
  onOpenBilling: () => void
  onOpenEditAccount: () => void
  onRetryQuota: () => void
}

export function ProfileIdentityCard({
  fullName,
  username,
  email,
  coinBalanceValue,
  isPro,
  isGlow,
  isFree,
  tierLabel,
  quotaLoading,
  quotaError,
  isUnlimited,
  hasQuotaData,
  usedPercent,
  remainingPercent,
  expiryDateStr,
  onOpenPricing,
  onOpenBilling,
  onOpenEditAccount,
  onRetryQuota,
}: ProfileIdentityCardProps) {
  const firstName = fullName?.trim().split(' ')[0] || 'Pengguna'
  const userInitials = fullName?.trim().charAt(0).toUpperCase() || 'S'
  const usernameLabel = username?.trim() ? `@${username.trim()}` : 'Atur username akun'

  return (
    <>
      {/* Mobile Unified Identity Card */}
      <div className="cluv-mobile-unified-card cluv-hide-desktop">
        <div className="cluv-mobile-unified-header">
          <div className="cluv-flex-row cluv-gap-2.5 cluv-items-center cluv-min-w-0">
            <div className="cluv-relative cluv-inline-flex cluv-flex-shrink-0">
              <div className={`cluv-avatar-ring ${isPro ? 'is-pro' : 'is-free'}`}>
                <div className="cluv-avatar-ring-inner">{userInitials}</div>
              </div>
              <div
                className={`cluv-avatar-badge-icon ${isPro ? 'is-pro' : isGlow ? 'is-glow' : 'is-free'}`}
                title={tierLabel}
              >
                {isPro ? <Crown size={9} /> : <Zap size={9} />}
              </div>
            </div>

            <div className="cluv-flex-col cluv-min-w-0">
              <span className="cluv-mobile-name cluv-truncate">Halo, {firstName}</span>
              <button
                type="button"
                onClick={onOpenEditAccount}
                className="cluv-link is-muted cluv-micro cluv-chip-dismiss-btn cluv-gap-1"
              >
                <span className="cluv-truncate">{usernameLabel}</span>
                <Pencil size={11} className="cluv-flex-shrink-0" />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="cluv-credit-capsule cluv-flex-shrink-0"
            onClick={onOpenPricing}
            title="Isi ulang AI Credits"
            aria-label="Kelola dan isi ulang AI Credits"
          >
            <span className="cluv-credit-capsule-val cluv-tabular-nums">
              <Zap size={12} />
              <span>{coinBalanceValue.toLocaleString('id-ID')}</span>
            </span>
            <span className="cluv-credit-capsule-divider" />
            <span className="cluv-credit-capsule-add">+</span>
          </button>
        </div>

        <ProfileQuotaMeter
          isFree={isFree}
          loading={quotaLoading}
          error={quotaError}
          isUnlimited={isUnlimited}
          hasQuotaData={hasQuotaData}
          usedPercent={usedPercent}
          remainingPercent={remainingPercent}
          expiryDateStr={expiryDateStr}
          onOpenBilling={onOpenBilling}
        />

        {quotaError && (
          <Alert
            variant="danger"
            compact
            action={
              <Button variant="outline" size="sm" onClick={onRetryQuota}>
                Muat Ulang
              </Button>
            }
          >
            {quotaError}
          </Alert>
        )}
      </div>

      {/* Desktop Identity Card */}
      <div className="cluv-card cluv-profile-desktop-card cluv-hide-mobile cluv-flex-col cluv-gap-4">
        <div className="cluv-flex-between cluv-items-start cluv-gap-2">
          <div className="cluv-flex-col cluv-gap-1 cluv-min-w-0">
            <h3 className="cluv-title-card cluv-m-0 cluv-truncate">
              {fullName?.trim() || 'Pengguna Skincluv'}
            </h3>
            <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-truncate">
              {username?.trim() ? `@${username.trim()}` : 'Username belum diatur'}
            </p>
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-truncate">
              {email || 'Akun Pengguna'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            iconLeft={<Pencil size={13} />}
            onClick={onOpenEditAccount}
            aria-label="Edit nama dan username"
          >
            Edit
          </Button>
        </div>

        <div className="cluv-divider cluv-my-0" />

        <div className="cluv-profile-desktop-credit-row">
          <div className="cluv-flex-col cluv-gap-0.5">
            <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">
              Saldo AI Credits
            </span>
            <span className="cluv-title-card cluv-text-gold cluv-tabular-nums cluv-flex-row cluv-items-center cluv-gap-1.5">
              <Zap size={16} />
              {coinBalanceValue.toLocaleString('id-ID')}
            </span>
          </div>
          <Button variant="outline" size="sm" to="/paket">
            Top Up
          </Button>
        </div>

        <ProfileQuotaMeter
          isFree={isFree}
          loading={quotaLoading}
          error={quotaError}
          isUnlimited={isUnlimited}
          hasQuotaData={hasQuotaData}
          usedPercent={usedPercent}
          remainingPercent={remainingPercent}
          expiryDateStr={expiryDateStr}
          onOpenBilling={onOpenBilling}
        />

        {quotaError && (
          <Alert
            variant="danger"
            compact
            action={
              <Button variant="outline" size="sm" onClick={onRetryQuota}>
                Muat Ulang
              </Button>
            }
          >
            {quotaError}
          </Alert>
        )}
      </div>
    </>
  )
}
