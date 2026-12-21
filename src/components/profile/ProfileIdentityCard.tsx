// src/components/profile/ProfileIdentityCard.tsx
// Kartu identitas pengguna & saldo AI Credits + meter Universal AI untuk tampilan Mobile & Desktop.

import { Crown, Pencil, Zap } from 'lucide-react'
import { Alert, Button, Card, Separator } from '@/components/ui'
import { cn } from '@/lib/utils'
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
      <Card size="sm" className="flex flex-col gap-3.5 lg:hidden">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative inline-flex shrink-0">
              <div
                className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-full p-0.5',
                  isPro
                    ? 'bg-linear-to-br from-gold to-warning'
                    : 'bg-linear-to-br from-primary to-brand-line'
                )}
              >
                <div className="flex h-full w-full items-center justify-center rounded-full bg-card font-display text-lg font-extrabold text-foreground">
                  {userInitials}
                </div>
              </div>
              <div
                title={tierLabel}
                className={cn(
                  'absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card',
                  isPro
                    ? 'bg-gold text-primary-foreground'
                    : isGlow
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-muted-foreground'
                )}
              >
                {isPro ? (
                  <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                ) : (
                  <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                )}
              </div>
            </div>

            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-bold text-foreground">Halo, {firstName}</span>
              <button
                type="button"
                onClick={onOpenEditAccount}
                className="inline-flex min-w-0 items-center gap-1 text-left text-xs text-muted-foreground transition-colors hover:text-primary cursor-pointer"
              >
                <span className="truncate">{usernameLabel}</span>
                <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPricing}
            title="Isi ulang AI Credits"
            aria-label="Kelola dan isi ulang AI Credits"
            className="inline-flex shrink-0 items-center overflow-hidden rounded-full border border-gold-line bg-gold-soft text-gold transition-colors hover:bg-gold-soft/80 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold tabular-nums">
              <Zap className="h-3 w-3" aria-hidden="true" />
              <span>{coinBalanceValue.toLocaleString('id-ID')}</span>
            </span>
            <span className="h-5 w-px bg-gold-line" aria-hidden="true" />
            <span className="px-2.5 py-1.5 text-xs font-extrabold">+</span>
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
      </Card>

      {/* Desktop Identity Card */}
      <Card className="hidden flex-col gap-4 lg:flex">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="truncate text-base font-bold text-foreground">
              {fullName?.trim() || 'Pengguna Skincluv'}
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              {username?.trim() ? `@${username.trim()}` : 'Username belum diatur'}
            </p>
            <p className="truncate text-xs text-muted-foreground">{email || 'Akun Pengguna'}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            iconLeft={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={onOpenEditAccount}
            aria-label="Edit nama dan username"
          >
            Edit
          </Button>
        </div>

        <Separator />

        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Saldo AI Credits
            </span>
            <span className="inline-flex items-center gap-1.5 text-lg font-extrabold text-gold tabular-nums">
              <Zap className="h-4 w-4" aria-hidden="true" />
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
      </Card>
    </>
  )
}
