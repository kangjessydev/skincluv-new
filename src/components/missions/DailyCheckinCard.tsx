// src/components/missions/DailyCheckinCard.tsx
// 7-day WIB check-in cycle card synced with flat DB daily_login reward (no fake multipliers).

import { Check, CheckCircle2, Flame, Sparkles } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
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
    currentStreakDays > 0 ? `Streak ${currentStreakDays} Hari 🔥` : 'Check-in Harian WIB'

  const renderDesktopAction = () => {
    if (!loginMission) {
      return (
        <Button variant="outline" size="sm" disabled>
          Belum Tersedia
        </Button>
      )
    }
    if (loginMission.is_claimed) {
      return (
        <Button
          variant="outline"
          size="sm"
          disabled
          iconLeft={<CheckCircle2 size={14} className="cluv-text-teal" />}
        >
          Sudah Check-in (Reset 00:00 WIB)
        </Button>
      )
    }
    return (
      <Button
        variant="primary"
        size="sm"
        loading={isClaimingThis}
        disabled={!canClaimDaily || isBusy}
        iconLeft={<Sparkles size={14} />}
        onClick={() => onClaim(loginMission)}
      >
        Check-in Sekarang (+{dailyReward} Credits) ⚡
      </Button>
    )
  }

  const renderMobileAction = () => {
    if (!loginMission) {
      return (
        <Button variant="outline" size="sm" block disabled>
          Check-in Belum Tersedia
        </Button>
      )
    }
    if (loginMission.is_claimed) {
      return (
        <Button
          variant="outline"
          size="sm"
          block
          disabled
          iconLeft={<CheckCircle2 size={14} className="cluv-text-teal" />}
        >
          Sudah Check-in Hari Ini (Reset 00:00 WIB)
        </Button>
      )
    }
    return (
      <Button
        variant="primary"
        size="sm"
        block
        loading={isClaimingThis}
        disabled={!canClaimDaily || isBusy}
        iconLeft={<Sparkles size={14} />}
        onClick={() => onClaim(loginMission)}
      >
        Check-in Sekarang (+{dailyReward} Credits) ⚡
      </Button>
    )
  }

  return (
    <div className="cluv-checkin-streak-card cluv-mb-5">
      <div className="cluv-checkin-header">
        <div className="cluv-checkin-title-wrap">
          <div className="cluv-flex-row cluv-items-center cluv-gap-2">
            <h2 className="cluv-checkin-title">
              <Flame size={17} className="cluv-text-gold" />
              <span>Check-in Harian (WIB)</span>
            </h2>
            <Badge variant="gold" size="sm" className="cluv-hide-mobile cluv-tabular-nums">
              {streakBadgeLabel}
            </Badge>
          </div>
          <div className="cluv-hide-desktop cluv-my-1">
            <Badge variant="gold" size="sm" className="cluv-tabular-nums">
              {streakBadgeLabel}
            </Badge>
          </div>
          <p className="cluv-checkin-subtitle">
            Login setiap hari dan klaim +{dailyReward} AI Credits setiap kali check-in (reset 00:00
            WIB).
          </p>
        </div>

        <div className="cluv-hide-mobile">{renderDesktopAction()}</div>
      </div>

      <div className="cluv-quest-tiles-grid cluv-hide-mobile">
        {checkinDays.map((d) => (
          <div
            key={d.day}
            className={`cluv-quest-tile ${
              d.isClaimed ? 'is-claimed' : d.isToday ? 'is-today' : 'is-locked'
            }`}
          >
            <span className="cluv-quest-tile-day">{d.label}</span>
            <div className="cluv-quest-tile-icon-wrap">
              {d.isClaimed ? (
                <Check size={18} strokeWidth={2.8} />
              ) : (
                <span className="cluv-tabular-nums">{d.reward}</span>
              )}
            </div>
            <span className="cluv-quest-tile-status">
              {d.isClaimed ? 'Klaim ✓' : d.isToday ? 'Hari Ini ⚡' : 'Menunggu'}
            </span>
          </div>
        ))}
      </div>

      <div className="cluv-checkin-timeline cluv-hide-desktop">
        {checkinDays.map((d) => (
          <div key={d.day} className="cluv-checkin-day">
            <span className="cluv-checkin-day-label">{d.label}</span>
            <div
              className={`cluv-checkin-bubble ${
                d.isClaimed ? 'is-claimed' : d.isToday ? 'is-active' : 'is-locked'
              }`}
            >
              {d.isClaimed ? (
                <Check size={14} strokeWidth={2.6} />
              ) : (
                <span className="cluv-tabular-nums">{d.reward}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="cluv-checkin-action-wrap cluv-hide-desktop">{renderMobileAction()}</div>
    </div>
  )
}
