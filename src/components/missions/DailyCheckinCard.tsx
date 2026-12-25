// src/components/missions/DailyCheckinCard.tsx
// 7-day WIB check-in cycle card synced with flat DB daily_login reward (no fake multipliers).

import { Check, CheckCircle2, Flame, Sparkles } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { CheckinDayItem, MissionView } from '@/hooks/useMissionsData'

export interface DailyCheckinCardProps {
  loginMission?: MissionView
  checkinDays: CheckinDayItem[]
  currentStreakDays: number
  claimingSlug: string | null
  onClaim: (mission: MissionView) => void
}

export function DailyCheckinCard({
  loginMission,
  checkinDays,
  currentStreakDays,
  claimingSlug,
  onClaim,
}: DailyCheckinCardProps) {
  const dailyReward = loginMission?.reward_coins ?? 2
  const canClaimDaily = Boolean(
    loginMission && !loginMission.is_claimed && loginMission.progress >= loginMission.target
  )
  const isClaimingThis = Boolean(loginMission && claimingSlug === loginMission.slug)
  const isBusy = Boolean(claimingSlug)

  const streakBadgeLabel =
    currentStreakDays > 0 ? `Streak ${currentStreakDays} Hari 🔥` : 'Mulai Streak Hari Ini'

  const renderAction = (block: boolean) => {
    if (!loginMission) {
      return (
        <Button variant="outline" size="sm" block={block} disabled>
          {block ? 'Check-in Belum Tersedia' : 'Belum Tersedia'}
        </Button>
      )
    }
    if (loginMission.is_claimed) {
      return (
        <Button
          variant="outline"
          size="sm"
          block={block}
          disabled
          iconLeft={<CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
        >
          {block ? 'Sudah Check-in Hari Ini (Reset 00:00 WIB)' : 'Sudah Check-in (Reset 00:00 WIB)'}
        </Button>
      )
    }
    return (
      <Button
        variant="primary"
        size="sm"
        block={block}
        loading={isClaimingThis}
        disabled={!canClaimDaily || isBusy}
        iconLeft={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
        onClick={() => onClaim(loginMission)}
      >
        Check-in Sekarang (+{dailyReward} Credits) ⚡
      </Button>
    )
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-foreground">
              <Flame className="h-4.5 w-4.5 text-gold" aria-hidden="true" />
              <span>Check-in Harian (WIB)</span>
            </h2>
            <Badge variant="gold" size="sm" className="tabular-nums">
              {streakBadgeLabel}
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Login setiap hari dan klaim +{dailyReward} AI Credits setiap kali check-in (reset 00:00
            WIB).
          </p>
        </div>

        <div className="hidden shrink-0 lg:block">{renderAction(false)}</div>
      </div>

      {/* Desktop 7-tile grid */}
      <div className="hidden grid-cols-7 gap-2 lg:grid">
        {checkinDays.map((d) => (
          <div
            key={d.day}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-colors',
              d.isClaimed
                ? 'border-brand-line bg-brand-soft/60 text-brand-foreground'
                : d.isToday
                  ? 'border-gold-line bg-gold-soft text-gold ring-1 ring-gold/25'
                  : 'border-border bg-muted/35 text-muted-foreground'
            )}
          >
            <span className="text-[11px] font-bold">{d.label}</span>
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border text-xs font-extrabold',
                d.isClaimed
                  ? 'border-primary bg-primary text-primary-foreground'
                  : d.isToday
                    ? 'border-gold bg-card text-gold'
                    : 'border-border bg-card text-muted-foreground'
              )}
            >
              {d.isClaimed ? (
                <Check className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
              ) : (
                <span className="tabular-nums">{d.reward}</span>
              )}
            </div>
            <span className="text-[10px] font-semibold">
              {d.isClaimed ? 'Klaim ✓' : d.isToday ? 'Hari Ini ⚡' : 'Menunggu'}
            </span>
          </div>
        ))}
      </div>

      {/* Mobile compact timeline */}
      <div className="grid grid-cols-7 gap-1 lg:hidden">
        {checkinDays.map((d) => (
          <div key={d.day} className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-semibold text-muted-foreground">{d.label}</span>
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border text-xs font-extrabold',
                d.isClaimed
                  ? 'border-primary bg-primary text-primary-foreground'
                  : d.isToday
                    ? 'border-gold bg-gold-soft text-gold'
                    : 'border-border bg-muted/40 text-muted-foreground'
              )}
            >
              {d.isClaimed ? (
                <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
              ) : (
                <span className="tabular-nums">{d.reward}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="lg:hidden">{renderAction(true)}</div>
    </Card>
  )
}
