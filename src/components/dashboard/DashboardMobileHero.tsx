// src/components/dashboard/DashboardMobileHero.tsx
// Mobile-only dashboard view: unified greeting/credits/scan card, AI weather companion & 8-item shortcuts.

import { useNavigate } from 'react-router-dom'
import {
  Bot,
  CalendarDays,
  FlaskConical,
  LayoutGrid,
  MessageCircle,
  ScanFace,
  ShieldCheck,
  Sparkles,
  SunMedium,
  Zap,
} from 'lucide-react'
import { Badge, Button, ScoreRing, Skeleton, SkeletonText } from '@/components/ui'
import type { DashboardMissionItem, DashboardSkinAssessment } from '@/hooks/useDashboardData'
import {
  cleanStatusLabel,
  getStatusVariant,
  type EnvironmentalWeather,
} from '@/utils/dashboardHelpers'

export interface DashboardMobileHeroProps {
  firstName: string
  userInitials: string
  hasPaidTier: boolean
  availableCredits: string
  loading: boolean
  skinAssessment?: DashboardSkinAssessment
  isNight: boolean
  weather: EnvironmentalWeather
  dailyMissions: DashboardMissionItem[]
  onOpenMoreSheet: () => void
}

export function DashboardMobileHero({
  firstName,
  userInitials,
  hasPaidTier,
  availableCredits,
  loading,
  skinAssessment,
  isNight,
  weather,
  dailyMissions,
  onOpenMoreSheet,
}: DashboardMobileHeroProps) {
  const navigate = useNavigate()
  const statusVariant = getStatusVariant(skinAssessment?.latest_status)

  return (
    <div className="cluv-mobile-dashboard cluv-hide-desktop">
      <div className="cluv-mobile-unified-card">
        <div className="cluv-mobile-unified-header">
          <div className="cluv-flex-row cluv-gap-2 cluv-items-center">
            <div className={`cluv-avatar-ring ${hasPaidTier ? 'is-pro' : 'is-free'}`}>
              <div className="cluv-avatar-ring-inner">{userInitials}</div>
            </div>
            <span className="cluv-mobile-name">Halo, {firstName}</span>
          </div>

          <button
            type="button"
            className="cluv-credit-capsule"
            onClick={() => navigate('/paket')}
            aria-label="Buka Paket Akses dan AI Credits"
            title="Kelola AI Credits & Paket"
          >
            <span className="cluv-credit-capsule-val cluv-tabular-nums">
              <Zap size={12} />
              <span>{availableCredits}</span>
            </span>
            <span className="cluv-credit-capsule-divider" />
            <span className="cluv-credit-capsule-add">+</span>
          </button>
        </div>

        {loading ? (
          <div className="cluv-mobile-unified-body">
            <Skeleton height={56} width={56} radius="50%" />
            <div className="cluv-flex-1">
              <Skeleton height={14} width={120} />
              <div className="cluv-mb-1" />
              <SkeletonText lines={2} />
            </div>
          </div>
        ) : skinAssessment?.has_face_scan ? (
          <div className="cluv-mobile-unified-body">
            <ScoreRing score={skinAssessment.latest_score} variant={statusVariant} size="sm" />

            <div className="cluv-mobile-skin-details">
              <div className="cluv-mobile-skin-chips">
                <Badge variant={statusVariant} dot size="sm">
                  {cleanStatusLabel(skinAssessment.latest_status)}
                </Badge>
                {skinAssessment.skin_type && (
                  <span className="cluv-badge is-slate is-sm">{skinAssessment.skin_type}</span>
                )}
                <span className="cluv-badge is-teal is-sm">
                  {isNight ? 'Fokus: Barrier' : 'Fokus: Proteksi UV'}
                </span>
              </div>

              <p className="cluv-mobile-skin-punchline">
                &ldquo;
                {skinAssessment.analysis_notes ||
                  'Kondisi kulit terjaga optimal. Tetap terhidrasi dan gunakan sunscreen harian.'}
                &rdquo;
              </p>

              <div className="cluv-mobile-skin-actions">
                <button
                  type="button"
                  onClick={() => navigate('/face-scan')}
                  className="cluv-mobile-action-pill is-primary"
                >
                  <ScanFace size={12} />
                  <span>Pindai Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/chatbot')}
                  className="cluv-mobile-action-pill is-subtle"
                >
                  <MessageCircle size={12} />
                  <span>Tanya AI</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="cluv-flex-col cluv-gap-2 cluv-w-full">
            <div className="cluv-flex-between cluv-items-center">
              <span className="cluv-title-card">Observasi Kulit AI</span>
              <span className="cluv-badge is-slate is-sm">Belum ada scan</span>
            </div>
            <p className="cluv-caption cluv-text-muted cluv-m-0">
              Pindai wajah untuk memetakan kondisi skin barrier kamu.
            </p>
            <Button
              variant="primary"
              size="sm"
              block
              iconLeft={<ScanFace size={14} />}
              to="/face-scan"
              className="cluv-mt-1"
            >
              Mulai Scan Wajah
            </Button>
          </div>
        )}
      </div>

      <div className="cluv-weather-bubble">
        <div className="cluv-weather-bubble-icon">
          <Bot size={16} />
        </div>
        <div className="cluv-weather-bubble-content">
          <div className="cluv-weather-bubble-header">
            <span className="cluv-weather-bubble-title">Skinsistant AI · Ritme Kulit Hari Ini</span>
            <span className="cluv-weather-bubble-tag">
              <SunMedium size={11} />
              <span>
                {weather.temp} · {weather.uvIndex}
              </span>
            </span>
          </div>
          <p className="cluv-weather-bubble-text">&ldquo;{weather.tip}&rdquo;</p>
        </div>
      </div>

      <div className="cluv-mobile-shortcuts" aria-label="Akses Cepat Mobile">
        <button
          onClick={() => navigate('/face-scan')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-teal">
            <ScanFace size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">Scan Wajah</span>
        </button>

        <button
          onClick={() => navigate('/ingredient-scan')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-blue">
            <FlaskConical size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">Scan Bahan</span>
        </button>

        <button
          onClick={() => navigate('/missions')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-amber">
            <Sparkles size={22} strokeWidth={2.2} />
            {dailyMissions.some((m) => !m.is_completed) && (
              <span className="cluv-mobile-shortcut-badge" />
            )}
          </div>
          <span className="cluv-mobile-shortcut-label">Misi Glow</span>
        </button>

        <button
          onClick={() => navigate('/chatbot')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-purple">
            <Bot size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">Tanya AI</span>
        </button>

        <button
          onClick={() => navigate('/scan-history')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-rose">
            <CalendarDays size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">Riwayat Scan</span>
        </button>

        <button
          onClick={() => navigate('/coin-history')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-indigo">
            <Zap size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">AI Credits</span>
        </button>

        <button
          onClick={() => navigate('/paket')}
          className="cluv-mobile-shortcut-btn"
          type="button"
        >
          <div className="cluv-mobile-shortcut-icon is-emerald">
            <ShieldCheck size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">Paket Akses</span>
        </button>

        <button onClick={onOpenMoreSheet} className="cluv-mobile-shortcut-btn" type="button">
          <div className="cluv-mobile-shortcut-icon is-slate">
            <LayoutGrid size={22} strokeWidth={2.2} />
          </div>
          <span className="cluv-mobile-shortcut-label">Lainnya</span>
        </button>
      </div>
    </div>
  )
}
