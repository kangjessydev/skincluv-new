// src/components/profile/ProfileIdentityCard.tsx
// Kartu identitas pengguna, badge paket aktif (Comply / Brand Suite / Free) & meter kuota Tulis Ulang AI.

import { Crown, Pencil, Sparkles, Store } from 'lucide-react'
import { Alert, Badge, Button, Card, Separator } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { SubscriptionBadgeMeta } from '@/utils/subscriptionHelpers'
import { ProfileQuotaMeter } from './ProfileQuotaMeter'

interface ProfileIdentityCardProps {
  fullName: string | null | undefined
  username: string | null | undefined
  email: string | null | undefined
  planMeta: SubscriptionBadgeMeta
  quotaLoading: boolean
  quotaError: string | null
  hasQuotaData: boolean
  usedCount: number
  limitCount: number
  remainingCount: number
  usedPercent: number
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
  planMeta,
  quotaLoading,
  quotaError,
  hasQuotaData,
  usedCount,
  limitCount,
  remainingCount,
  usedPercent,
  expiryDateStr,
  onOpenPricing,
  onOpenBilling,
  onOpenEditAccount,
  onRetryQuota,
}: ProfileIdentityCardProps) {
  const firstName = fullName?.trim().split(' ')[0] || 'Pengguna'
  const userInitials = fullName?.trim().charAt(0).toUpperCase() || 'S'
  const usernameLabel = username?.trim() ? `@${username.trim()}` : 'Atur username akun'

  const PlanIcon =
    planMeta.tier === 'brand_suite'
      ? Store
      : planMeta.isPaid
        ? Crown
        : Sparkles

  const badgeVariant = planMeta.isHighlight ? 'gold' : planMeta.isPaid ? 'brand' : 'secondary'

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
                  planMeta.isHighlight
                    ? 'bg-linear-to-br from-gold to-warning'
                    : 'bg-linear-to-br from-primary to-brand-line'
                )}
              >
                <div className="flex h-full w-full items-center justify-center rounded-full bg-card font-display text-lg font-extrabold text-foreground">
                  {userInitials}
                </div>
              </div>
              <div
                title={`${planMeta.fullLabel} (${planMeta.statusLabel})`}
                className={cn(
                  'absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card',
                  planMeta.isHighlight
                    ? 'bg-gold text-primary-foreground'
                    : planMeta.isPaid
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-muted-foreground'
                )}
              >
                <PlanIcon className="h-2.5 w-2.5" aria-hidden="true" />
              </div>
            </div>

            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-bold text-foreground">Halo, {firstName}</span>
              <button
                type="button"
                onClick={onOpenEditAccount}
                className="inline-flex min-w-0 cursor-pointer items-center gap-1 text-left text-xs text-muted-foreground transition-colors hover:text-primary"
              >
                <span className="truncate">{usernameLabel}</span>
                <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPricing}
            aria-label={`Paket ${planMeta.shortLabel} (${planMeta.statusLabel}), kelola paket`}
            className="shrink-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant={badgeVariant} size="sm" icon={<PlanIcon className="h-3 w-3" aria-hidden="true" />}>
              {planMeta.shortLabel} · {planMeta.statusLabel}
            </Badge>
          </button>
        </div>

        <ProfileQuotaMeter
          loading={quotaLoading}
          error={quotaError}
          hasQuotaData={hasQuotaData}
          usedCount={usedCount}
          limitCount={limitCount}
          remainingCount={remainingCount}
          usedPercent={usedPercent}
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
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Status Paket
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={badgeVariant} size="sm" icon={<PlanIcon className="h-3 w-3" aria-hidden="true" />}>
                {planMeta.shortLabel}
              </Badge>
              <span className="text-xs font-semibold text-muted-foreground">
                {planMeta.statusLabel}
              </span>
            </div>
          </div>
          <Button variant="outline" size="sm" to="/paket">
            {planMeta.isPaid ? 'Kelola' : 'Upgrade'}
          </Button>
        </div>

        <ProfileQuotaMeter
          loading={quotaLoading}
          error={quotaError}
          hasQuotaData={hasQuotaData}
          usedCount={usedCount}
          limitCount={limitCount}
          remainingCount={remainingCount}
          usedPercent={usedPercent}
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
