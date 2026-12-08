// src/pages/app/DashboardPage.tsx
// Skincluv Fresh Tech Dashboard (100% v0.dev Human Proportions & Plus Jakarta Sans)
// Real Skincluv Navigation + Real User Data + Live Subscriptions & Scans

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  SunMedium,
  ScanFace,
  FlaskConical,
  AlertTriangle,
  Clock,
  Bot,
  Zap,
  MessageCircle,
  Moon,
  TrendingUp,
  TrendingDown,
  Minus,
  Smartphone,
  LayoutGrid,
  Receipt,
  UserCheck,
  Shield,
  CircleHelp,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useDashboardData, type DashboardMissionItem } from '@/hooks/useDashboardData'
import { Alert, Badge, Button, Skeleton, SkeletonText, EmptyFaceScan, BottomSheet } from '@/components/ui'
import { isActivePremium } from '@/utils/subscriptionHelpers'
import '@/styles/cluv/app/dashboard.css'

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours()
  if (hour >= 4 && hour < 11) return 'pagi'
  if (hour >= 11 && hour < 15) return 'siang'
  if (hour >= 15 && hour < 18) return 'sore'
  return 'malam'
}

function getEnvironmentalWeather() {
  const hour = new Date().getHours()
  if (hour >= 4 && hour < 11) {
    return {
      temp: 'Ritme Pagi',
      uvIndex: 'Fokus Proteksi UV',
      timeLabel: 'Pagi Hari',
      tip: 'Pagi yang segar bestie! Sebelum beraktivitas di luar, pastikan aplikasikan sunscreen minimal SPF 30–50 secara merata ya.',
    }
  }
  if (hour >= 11 && hour < 15) {
    return {
      temp: 'Ritme Siang',
      uvIndex: 'Puncak Sinar Tropis',
      timeLabel: 'Siang Hari',
      tip: 'Jam puncak paparan sinar matahari tropis bestie! Jaga hidrasi dan jangan lupa re-apply sunscreen jika beraktivitas di luar ruangan.',
    }
  }
  if (hour >= 15 && hour < 18) {
    return {
      temp: 'Ritme Sore',
      uvIndex: 'Fase Pemulihan',
      timeLabel: 'Sore Hari',
      tip: 'Matahari mulai teduh bestie. Segera bersihkan wajah dari keringat dan polusi setelah selesai beraktivitas seharian!',
    }
  }
  return {
    temp: 'Ritme Malam',
    uvIndex: 'Regenerasi Barrier',
    timeLabel: 'Malam Hari',
    tip: 'Waktunya istirahat bestie. Optimalkan regenerasi skin barrier malam ini dengan double cleansing dan moisturizer yang menenangkan!',
  }
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { profile, subscription, coinBalance } = useAuthStore()
  const { data, loading } = useDashboardData()

  const currentHour = new Date().getHours()
  const isNight = currentHour >= 17 || currentHour < 4

  const [showExpiryBanner, setShowExpiryBanner] = useState(true)
  const [showAppBanner, setShowAppBanner] = useState(() => !localStorage.getItem('skincluv_dismiss_app_banner'))
  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false)

  const weather = getEnvironmentalWeather()

  const skinAssessment = data?.skin_assessment
  const productSummary = data?.product_summary ?? { total_products_scanned: 0, safe_products_count: 0, avg_safety_score: null }
  const missions = data?.missions ?? { completed: 0, total: 3, active_list: [] }
  const recentScans = data?.recent_scans ?? []
  const scanCounts = data?.scan_counts ?? { face_total: 0, ingredient_total: 0, total: 0 }
  // face_trend: 7 titik scan wajah non-repeat (dari RPC migration 082)
  // Dibalik ke ASC agar chart berjalan kiri→kanan (terlama ke terbaru)
  const faceTrend = [...(data?.face_trend ?? [])].reverse()
  // Guardrail RFC 019: chart hanya ditampilkan bila ≥3 scan wajah unik tersedia
  const hasEnoughTrendData = scanCounts.face_total >= 3

  // Transformation & Comparison Baseline calculation
  const baselineScan = faceTrend.length > 1 ? faceTrend[0] : null
  const latestScan = faceTrend.length > 0 ? faceTrend[faceTrend.length - 1] : null
  const deltaScore = latestScan && baselineScan ? ((latestScan.score ?? 0) - (baselineScan.score ?? 0)) : 0
  const hasComparisonData = faceTrend.length >= 2

  // Curated Daily Glow Missions (connected to DB progress & actions)
  const dailyMissions: DashboardMissionItem[] = missions.active_list?.length
    ? missions.active_list
    : [
        {
          id: 'm-face-scan',
          name: isNight ? 'Evaluasi Skin Barrier Malam' : 'Observasi Kondisi Kulit Pagi',
          coin_reward: 5,
          current_count: skinAssessment?.has_face_scan ? 1 : 0,
          target_count: 1,
          is_completed: Boolean(skinAssessment?.has_face_scan),
        },
        {
          id: 'm-ing-scan',
          name: 'Pemeriksaan Bahan Skincare Harian',
          coin_reward: 5,
          current_count: productSummary.total_products_scanned > 0 ? 1 : 0,
          target_count: 1,
          is_completed: productSummary.total_products_scanned > 0,
        },
        {
          id: 'm-ai-chat',
          name: isNight ? 'Tanya Rutinitas Regenerasi ke AI' : 'Konsultasi Proteksi UV ke AI',
          coin_reward: 3,
          current_count: 0,
          target_count: 1,
          is_completed: false,
        },
      ]

  const userName = profile?.full_name || 'Pengguna'
  const firstName = userName.split(' ')[0]
  const userInitials = profile?.full_name
    ? profile.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'SC'

  const timeOfDay = getTimeOfDayGreeting()
  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  // Subscription Expiry Check
  let daysRemaining: number | null = null
  if (subscription?.expires_at) {
    const diffTime = new Date(subscription.expires_at).getTime() - new Date().getTime()
    daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)))
  }
  const showExpiryAlert = showExpiryBanner && daysRemaining !== null && daysRemaining <= 3

  // Last Scan Date
  const lastScanDate = skinAssessment?.latest_scanned_at
    ? new Date(skinAssessment.latest_scanned_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  const isPro = isActivePremium(subscription)
  const availableCredits = (coinBalance?.balance ?? 0).toLocaleString()

  const cleanStatusLabel = (status?: string): string => {
    if (!status) return 'Optimal'
    const s = status.toLowerCase()
    if (s.includes('optimal') || s.includes('sehat')) return 'Optimal'
    if (s.includes('baik')) return 'Baik'
    if (s.includes('perhatian') || s.includes('waspada')) return 'Perhatian'
    if (s.includes('kritis') || s.includes('bahaya') || s.includes('peringatan')) return 'Waspada'
    return 'Normal'
  }

  const getStatusVariant = (status?: string): 'optimal' | 'attention' | 'alert' | 'neutral' => {
    if (!status) return 'neutral'
    const s = status.toLowerCase()
    if (s.includes('optimal') || s.includes('baik') || s.includes('sehat')) return 'optimal'
    if (s.includes('perhatian') || s.includes('waspada')) return 'attention'
    if (s.includes('kritis') || s.includes('bahaya') || s.includes('peringatan')) return 'alert'
    return 'neutral'
  }

  return (
    <div className="cluv-canvas-grid cluv-dashboard-view cluv-animate-fade">
      {/* SUBSCRIPTION EXPIRY REMINDER (Quiet & Sleek) */}
      {showExpiryAlert && (
        <Alert
          variant="warning"
          icon={daysRemaining === 1 ? <AlertTriangle size={18} /> : <Clock size={18} />}
          title="Masa Aktif Paket Segera Berakhir"
          action={
            <Button variant="primary" size="sm" to="/pricing">
              Perpanjang
            </Button>
          }
          onClose={() => setShowExpiryBanner(false)}
        >
          Paket Akses kamu tersisa <strong>{daysRemaining} hari</strong> ({subscription?.expires_at ? new Date(subscription.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'segera'}).
        </Alert>
      )}

      {/* NATIVE ANDROID APP PROMO BANNER (Quiet & Dismissible) */}
      {showAppBanner && (
        <Alert
          variant="info"
          icon={<Smartphone size={18} />}
          title="Aplikasi Android Skincluv Sudah Tersedia"
          action={
            <Button variant="primary" size="sm" to="/download">
              Unduh APK
            </Button>
          }
          onClose={() => {
            localStorage.setItem('skincluv_dismiss_app_banner', 'true')
            setShowAppBanner(false)
          }}
        >
          Akses kamera langsung tanpa lag, bebas klik izin browser berulang, dan hemat kuota data.
        </Alert>
      )}

      {/* =====================================================================
          1. DESKTOP VIEW (> 879px): Greeting Header + Ambient Strip + Split-Hero Bento
          ===================================================================== */}
      <header className="cluv-dashboard-header cluv-hide-mobile">
        <div className="cluv-header-top-row">
          <div>
            <h1 className="cluv-title-section">Selamat {timeOfDay}, {firstName} ✨</h1>
            <p className="cluv-subtitle cluv-mt-1">{todayFormatted}</p>
          </div>

          {/* Sleek Ambient Context Strip (Compact, non-stretching header pills) */}
          <div className="cluv-ambient-strip" aria-label="Kondisi Lingkungan Hari Ini">
            <Badge variant="gold" size="sm" icon={<SunMedium size={13} />} title="Suhu dan indeks radiasi UV saat ini">
              {weather.temp} · {weather.uvIndex}
            </Badge>
            <Badge variant="teal" size="sm" icon={<ShieldCheck size={13} />} title="Fokus perlindungan biologis kulit saat ini">
              {isNight ? 'Fase Regenerasi Malam' : 'Proteksi UV Aktif'}
            </Badge>
          </div>
        </div>
      </header>

      {/* 2. DESKTOP HERO GRID: Observasi Visual Kulit (1.55fr) + Keamanan Komposisi Lab (1fr) */}
      <div className="cluv-bento-grid is-hero cluv-desktop-hero-section cluv-hide-mobile">
        {/* Observasi Visual Kulit */}
        <section className="cluv-bento-card">
          <div className="cluv-bento-header">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm">
                <ScanFace size={20} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">Observasi Visual AI</span>
              <h2 className="cluv-title-card">Kondisi Kulit Terkini</h2>
            </div>
            {skinAssessment?.has_face_scan && (
              <div className="cluv-bento-header-action">
                <Button variant="outline" size="sm" iconLeft={<ScanFace size={14} />} to="/face-scan">
                  Pindai Ulang
                </Button>
              </div>
            )}
          </div>

          <div className="cluv-bento-body">
            {loading ? (
              <div className="cluv-flex-row cluv-gap-4 cluv-items-center cluv-py-6">
                <Skeleton height={80} width={80} radius="50%" />
                <div className="cluv-flex-1">
                  <Skeleton height={18} width={160} />
                  <div className="cluv-mb-2" />
                  <SkeletonText lines={2} />
                </div>
              </div>
            ) : skinAssessment?.has_face_scan ? (
              <div className="cluv-flex-row cluv-gap-4 cluv-items-start cluv-mt-5">
                {/* Biometric Circular Score Ring */}
                <div className="cluv-score-ring is-md cluv-flex-shrink-0">
                  <svg className="cluv-score-svg" viewBox="0 0 80 80">
                    <circle className="cluv-score-bg-circle" cx="40" cy="40" r="34" strokeWidth="6" />
                    <circle
                      className={`cluv-score-fg-circle is-${getStatusVariant(skinAssessment.latest_status)}`}
                      cx="40"
                      cy="40"
                      r="34"
                      strokeWidth="6"
                      strokeDasharray={213.6}
                      strokeDashoffset={213.6 - (213.6 * Math.min(Math.max(skinAssessment.latest_score || 0, 0), 100)) / 100}
                    />
                  </svg>
                  <div className="cluv-score-center">
                    <span className="cluv-score-val">{skinAssessment.latest_score ?? '-'}</span>
                    <span className="cluv-score-max">/100</span>
                  </div>
                </div>

                {/* Qualitative Badges & AI Observation */}
                <div className="cluv-flex-1">
                  <div className="cluv-flex-row cluv-gap-2 cluv-items-center cluv-flex-wrap">
                    <Badge variant={getStatusVariant(skinAssessment.latest_status)} dot size="sm">
                      {cleanStatusLabel(skinAssessment.latest_status)}
                    </Badge>
                    {skinAssessment.skin_type && (
                      <span className="cluv-badge is-slate is-sm">
                        Tipe: {skinAssessment.skin_type}
                      </span>
                    )}
                    {skinAssessment.trend_label && (
                      <span className="cluv-badge is-teal is-sm">
                        {skinAssessment.trend_label}
                      </span>
                    )}
                  </div>

                  <p className="cluv-body cluv-mt-3 cluv-line-relaxed cluv-text-muted cluv-desktop-note-clamp">
                    "{skinAssessment.analysis_notes || 'Kondisi skin barrier terpantau terjaga. Pertahankan hidrasi harian dan proteksi UV.'}"
                  </p>

                  {lastScanDate && (
                    <span className="cluv-caption cluv-text-muted cluv-mt-2 cluv-block">
                      Analisis terakhir · {lastScanDate}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="cluv-py-6">
                <EmptyFaceScan onScan={() => navigate('/face-scan')} />
              </div>
            )}
          </div>

          {skinAssessment?.has_face_scan && (
            <div className="cluv-bento-footer">
              <span className="cluv-caption cluv-text-muted">Konsultasikan perkembangan ini</span>
              <Button
                variant="ghost"
                size="sm"
                iconLeft={<MessageCircle size={14} />}
                iconRight={<ChevronRight size={14} />}
                to="/chatbot"
              >
                Tanya Skinsistant
              </Button>
            </div>
          )}
        </section>

        {/* Keamanan Komposisi Skincare (Lab) */}
        <section className="cluv-bento-card">
          <div className="cluv-bento-header is-inline">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm is-blue">
                <FlaskConical size={20} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">Keamanan Skincare</span>
              <h2 className="cluv-title-card">Pemeriksaan Bahan</h2>
            </div>
          </div>

          <div className="cluv-bento-body">
            {/* Lab Metrics Badges */}
            <div className="cluv-lab-metrics-strip">
              <span className="cluv-lab-metric-badge">
                Diuji: <strong>{productSummary.total_products_scanned}</strong>
              </span>
              <span className="cluv-lab-metric-badge is-teal">
                Aman: <strong>{productSummary.safe_products_count}</strong>
              </span>
              <span className="cluv-lab-metric-badge is-blue">
                Skor: <strong>{productSummary.avg_safety_score !== null ? `${productSummary.avg_safety_score}/100` : '-'}</strong>
              </span>
            </div>

            <p className="cluv-body cluv-mt-4 cluv-line-relaxed">
              {productSummary.total_products_scanned > 0
                ? 'Produk skincare yang kamu gunakan terpantau ramah bagi skin barrier. Pastikan urutan pemakaian dan layering bahan aktif tidak bertabrakan.'
                : 'Pindai label komposisi produk (serum, toner, sunscreen) untuk mendeteksi bahan komedogenik atau iritan berbahaya.'}
            </p>
          </div>

          <div className="cluv-bento-footer">
            <span className="cluv-caption cluv-text-muted">
              {productSummary.total_products_scanned > 0 ? `${productSummary.total_products_scanned} produk terdaftar` : 'Belum ada produk'}
            </span>
            <Button
              variant="ghost"
              size="sm"
              iconRight={<ChevronRight size={14} />}
              to="/ingredient-scan"
            >
              {productSummary.total_products_scanned > 0 ? 'Pindai Produk Baru' : 'Mulai Pindai'}
            </Button>
          </div>
        </section>
      </div>




      {/* =====================================================================
          2. MOBILE VIEW (<= 879px): AI Weather Companion + Unified Skin Bento
          ===================================================================== */}
      <div className="cluv-mobile-dashboard cluv-hide-desktop">
        {/* UNIFIED BENTO SKIN CARD (Posisi Teratas di Mobile: Sapaan + Dompet + Observasi Kulit) */}
        <div className="cluv-mobile-unified-card">
          {/* Header Menyatu: Avatar Ring + Sapaan Bersih + Kapsul Kredit */}
          <div className="cluv-mobile-unified-header">
            <div className="cluv-flex-row cluv-gap-2 cluv-items-center">
              <div className={`cluv-avatar-ring ${isPro ? 'is-pro' : 'is-free'}`}>
                <div className="cluv-avatar-ring-inner">{userInitials}</div>
              </div>
              <span className="cluv-mobile-name">Halo, {firstName}</span>
            </div>

            <div
              className="cluv-credit-capsule"
              onClick={() => navigate('/pricing')}
              title="Isi ulang credits"
            >
              <span className="cluv-credit-capsule-val">
                <Zap size={12} />
                <span>{availableCredits}</span>
              </span>
              <span className="cluv-credit-capsule-divider" />
              <span className="cluv-credit-capsule-add">+</span>
            </div>
          </div>

          {/* Body: Score Ring + Details + Mini Action Pills */}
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
              <div className="cluv-score-ring is-sm">
                <svg className="cluv-score-svg" viewBox="0 0 80 80">
                  <circle className="cluv-score-bg-circle" cx="40" cy="40" r="34" strokeWidth="7" />
                  <circle
                    className={`cluv-score-fg-circle is-${getStatusVariant(skinAssessment.latest_status)}`}
                    cx="40"
                    cy="40"
                    r="34"
                    strokeWidth="7"
                    strokeDasharray={213.6}
                    strokeDashoffset={213.6 - (213.6 * Math.min(Math.max(skinAssessment.latest_score || 0, 0), 100)) / 100}
                  />
                </svg>
                <div className="cluv-score-center">
                  <span className="cluv-score-val">{skinAssessment.latest_score ?? '-'}</span>
                  <span className="cluv-score-max">/100</span>
                </div>
              </div>

              <div className="cluv-mobile-skin-details">
                <div className="cluv-mobile-skin-chips">
                  <Badge variant={getStatusVariant(skinAssessment.latest_status)} dot size="sm">
                    {cleanStatusLabel(skinAssessment.latest_status)}
                  </Badge>
                  {skinAssessment.skin_type && (
                    <span className="cluv-badge is-slate is-sm">
                      {skinAssessment.skin_type}
                    </span>
                  )}
                  <span className="cluv-badge is-teal is-sm">
                    {isNight ? 'Fokus: Barrier' : 'Fokus: Proteksi UV'}
                  </span>
                </div>

                <p className="cluv-mobile-skin-punchline">
                  "{skinAssessment.analysis_notes || 'Kondisi kulit terjaga optimal. Tetap terhidrasi dan gunakan sunscreen harian.'}"
                </p>

                <div className="cluv-mobile-skin-actions">
                  <button
                    onClick={() => navigate('/face-scan')}
                    className="cluv-mobile-action-pill is-primary"
                  >
                    <ScanFace size={12} />
                    <span>Pindai Ulang</span>
                  </button>
                  <button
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
              <Button variant="primary" size="sm" block iconLeft={<ScanFace size={14} />} to="/face-scan" className="cluv-mt-1">
                Mulai Scan Wajah
              </Button>
            </div>
          )}
        </div>

        {/* SKINSISTANT AI WEATHER COMPANION BUBBLE (Posisi di bawah Bento Halo) */}
        <div className="cluv-weather-bubble">
          <div className="cluv-weather-bubble-icon">
            <Bot size={16} />
          </div>
          <div className="cluv-weather-bubble-content">
            <div className="cluv-weather-bubble-header">
              <span className="cluv-weather-bubble-title">Skinsistant AI · Ritme Kulit Hari Ini</span>
              <span className="cluv-weather-bubble-tag">
                <SunMedium size={11} />
                <span>{weather.temp} · {weather.uvIndex}</span>
              </span>
            </div>
            <p className="cluv-weather-bubble-text">"{weather.tip}"</p>
          </div>
        </div>

        {/* 8-Item Squircle Shortcuts (Gojek-Style 2x4: 7 Layanan Utama + 1 Lainnya) */}
        <div className="cluv-mobile-shortcuts" aria-label="Akses Cepat Mobile">
          <button onClick={() => navigate('/face-scan')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-teal">
              <ScanFace size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">Scan Wajah</span>
          </button>

          <button onClick={() => navigate('/ingredient-scan')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-blue">
              <FlaskConical size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">Scan Bahan</span>
          </button>

          <button onClick={() => navigate('/missions')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-amber">
              <Sparkles size={22} strokeWidth={2.2} />
              {dailyMissions.some((m) => !m.is_completed) && (
                <span className="cluv-mobile-shortcut-badge" />
              )}
            </div>
            <span className="cluv-mobile-shortcut-label">Misi Glow</span>
          </button>

          <button onClick={() => navigate('/chatbot')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-purple">
              <Bot size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">Tanya AI</span>
          </button>

          <button onClick={() => navigate('/scan-history')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-rose">
              <CalendarDays size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">Riwayat Scan</span>
          </button>

          <button onClick={() => navigate('/coin-history')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-indigo">
              <Zap size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">AI Credits</span>
          </button>

          <button onClick={() => navigate('/pricing')} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-emerald">
              <ShieldCheck size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">Paket Akses</span>
          </button>

          <button onClick={() => setIsMoreSheetOpen(true)} className="cluv-mobile-shortcut-btn" type="button">
            <div className="cluv-mobile-shortcut-icon is-slate">
              <LayoutGrid size={22} strokeWidth={2.2} />
            </div>
            <span className="cluv-mobile-shortcut-label">Lainnya</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          3. SHARED SECTIONS: Trend & Rutinitas + Riwayat Scan & Sirkadian
          ===================================================================== */}
      {/* MIDDLE GRID: TREN KULIT (1.55fr) + RUTINITAS AM/PM (1fr) */}
      <div className="cluv-bento-grid is-hero">
        {/* Scan Score Trend Chart — RFC 019 guardrail: ≥3 titik data */}
        <section className="cluv-bento-card">
          <div className="cluv-bento-header">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm">
                <CalendarDays size={18} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card">Tren Analisis Kulit</h2>
              <p className="cluv-caption cluv-text-muted">
                {hasEnoughTrendData
                  ? `${recentScans.length} scan terakhir · skor wajah`
                  : `${recentScans.length} scan — butuh minimal 3 untuk melihat tren`}
              </p>
            </div>
            <div className="cluv-bento-header-action">
              <Button variant="outline" size="sm" iconRight={<ArrowUpRight size={14} />} to="/scan-history">
                Riwayat
              </Button>
            </div>
          </div>

          <div className="cluv-bento-body">
            {loading ? (
              <div className="cluv-flex-row cluv-gap-3 cluv-items-end cluv-bars-skeleton">
                {[60, 80, 45, 95, 70, 88, 75].map((h, i) => (
                  <Skeleton key={i} height={`${h}%`} width="100%" radius="8px 8px 0 0" />
                ))}
              </div>
            ) : hasEnoughTrendData ? (
              <div className="cluv-bars-row">
                {faceTrend.map((point, index, arr) => {
                  const isLatest = index === arr.length - 1
                  const scoreVal = point.score ?? 0
                  const dateLabel = new Date(point.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
                  return (
                    <div key={point.id} className="cluv-bar-col">
                      <div className="cluv-bar-track">
                        <div
                          className={`cluv-bar-pillar ${isLatest ? 'is-latest' : ''}`}
                          style={{ height: `${scoreVal}%` }}
                        />
                        {isLatest && (
                          <span className="cluv-bar-tooltip">{scoreVal}</span>
                        )}
                      </div>
                      <span className="cluv-bar-label">
                        {dateLabel.split(' ')[0]} {dateLabel.split(' ')[1] ?? ''}
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="cluv-text-center cluv-py-6">
                <CalendarDays size={32} strokeWidth={1.5} className="cluv-text-muted cluv-mx-auto" />
                <h4 className="cluv-title-card cluv-mt-2">Belum cukup data tren</h4>
                <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-empty-desc">
                  Lakukan setidaknya 3 Analisis Kulit AI untuk melihat grafik perkembangan kulitmu.
                </p>
                <Button variant="primary" size="sm" iconLeft={<ScanFace size={15} />} to="/face-scan" className="cluv-mt-4">
                  Mulai Analisis
                </Button>
              </div>
            )}
          </div>

          {/* Scan count summary pills */}
          <div className="cluv-bento-footer cluv-flex-wrap cluv-gap-2">
            <Badge variant="teal" size="sm" icon={<ScanFace size={13} />}>
              {scanCounts.face_total} Wajah
            </Badge>
            <Badge variant="slate" size="sm" icon={<FlaskConical size={13} />}>
              {scanCounts.ingredient_total} Komposisi
            </Badge>
            {productSummary.total_products_scanned > 0 && (
              <Badge variant="teal" size="sm" icon={<ShieldCheck size={13} />}>
                {productSummary.safe_products_count}/{productSummary.total_products_scanned} Aman
              </Badge>
            )}
          </div>
        </section>

        {/* Misi Glow Hari Ini (Gamifikasi Harian & Rewards) */}
        <section className="cluv-bento-card">
          <div className="cluv-bento-header">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm is-gold">
                <Sparkles size={18} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card">Misi Glow Hari Ini</h2>
              <p className="cluv-caption cluv-text-muted">
                Selesaikan misi · Raih AI Credits
              </p>
            </div>
            <div className="cluv-bento-header-action">
              <div className="cluv-flex-col cluv-items-end">
                <Badge variant="teal" size="sm">
                  {dailyMissions.filter((m) => m.is_completed).length}/{dailyMissions.length} Selesai
                </Badge>
                <div className="cluv-routine-progress-track">
                  <div
                    className="cluv-routine-progress-bar"
                    style={{
                      width: `${Math.round((dailyMissions.filter((m) => m.is_completed).length / Math.max(dailyMissions.length, 1)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="cluv-bento-body">
            {/* Daftar Misi Interaktif */}
            <div className="cluv-mission-list cluv-mt-2">
              {dailyMissions.map((mission) => (
                <div
                  key={mission.id}
                  onClick={() => {
                    if (mission.id.includes('face')) navigate('/face-scan')
                    else if (mission.id.includes('ing')) navigate('/ingredient-scan')
                    else navigate('/chatbot')
                  }}
                  className={`cluv-mission-card ${mission.is_completed ? 'is-completed' : ''}`}
                  role="button"
                  tabIndex={0}
                >
                  <div className="cluv-mission-info">
                    <span className="cluv-mission-checkbox">
                      {mission.is_completed && <Check size={14} strokeWidth={3} />}
                    </span>
                    <div className="cluv-mission-text">
                      <p className="cluv-mission-title">{mission.name}</p>
                      <span className="cluv-mission-desc">
                        {mission.is_completed ? 'Misi selesai · Kredit terklaim' : 'Ketuk untuk selesaikan misi'}
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant={mission.is_completed ? 'slate' : 'gold'}
                    size="sm"
                    icon={<Zap size={11} />}
                  >
                    +{mission.coin_reward}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="cluv-bento-footer">
            <Button
              variant="ghost"
              size="sm"
              block
              iconRight={<ChevronRight size={14} />}
              to="/missions"
            >
              Buka Detail Misi &amp; Reward
            </Button>
          </div>
        </section>
      </div>

      {/* 4. BOTTOM BENTO GRID: Transformasi & Komparasi (1.55fr) + Skinsistant AI Coach (1fr) */}
      <div className="cluv-bento-grid is-hero">
        {/* Kolom Kiri: Transformasi & Komparasi Klinis */}
        <section className="cluv-bento-card">
          <div className="cluv-bento-header">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm">
                <HeartPulse size={18} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card">Transformasi &amp; Komparasi</h2>
              <p className="cluv-caption cluv-text-muted">
                Evaluasi kemajuan skin barrier lintas waktu
              </p>
            </div>
            <div className="cluv-bento-header-action">
              <Button variant="outline" size="sm" iconRight={<ArrowUpRight size={14} />} to="/scan-history">
                Riwayat
              </Button>
            </div>
          </div>

          <div className="cluv-bento-body">
            {loading ? (
              <div className="cluv-flex-row cluv-gap-4 cluv-items-center cluv-py-6">
                <Skeleton height={60} width={60} radius="50%" />
                <div className="cluv-flex-1"><SkeletonText lines={2} /></div>
                <Skeleton height={60} width={60} radius="50%" />
              </div>
            ) : hasComparisonData && baselineScan && latestScan ? (
              <div className="cluv-mt-5">
                {/* Side-by-Side Comparison Box */}
                <div className="cluv-compare-box">
                  {/* Kolom Kiri: Baseline */}
                  <div className="cluv-compare-col">
                    <span className="cluv-compare-label">Baseline</span>
                    <div className="cluv-score-ring is-sm">
                      <svg className="cluv-score-svg" viewBox="0 0 80 80">
                        <circle className="cluv-score-bg-circle" cx="40" cy="40" r="34" strokeWidth="7" />
                        <circle
                          className="cluv-score-fg-circle is-optimal"
                          cx="40"
                          cy="40"
                          r="34"
                          strokeWidth="7"
                          strokeDasharray={213.6}
                          strokeDashoffset={213.6 - (213.6 * Math.min(baselineScan.score, 100)) / 100}
                        />
                      </svg>
                      <div className="cluv-score-center">
                        <span className="cluv-score-val">{baselineScan.score}</span>
                        <span className="cluv-score-max">/100</span>
                      </div>
                    </div>
                    <span className="cluv-compare-date">
                      {new Date(baselineScan.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>

                  {/* Kolom Tengah: Delta Indicator & MCID */}
                  <div className="cluv-compare-mid">
                    <span className={`cluv-delta-pill ${deltaScore > 0 ? 'is-positive' : deltaScore === 0 ? 'is-neutral' : 'is-attention'}`}>
                      {deltaScore > 0 ? <TrendingUp size={14} /> : deltaScore < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
                      <span>{deltaScore > 0 ? `+${deltaScore} Poin` : deltaScore < 0 ? `${deltaScore} Poin` : 'Stabil'}</span>
                    </span>
                    <ArrowRight size={18} className="cluv-text-muted" />
                    <span className="cluv-compare-note">
                      {Math.abs(deltaScore) >= 5
                        ? (deltaScore > 0 ? 'Kemajuan Bermakna (>MCID)' : 'Perlu Perhatian Barrier')
                        : 'Stabil (Noise < 5 Poin)'}
                    </span>
                  </div>

                  {/* Kolom Kanan: Observasi Terkini */}
                  <div className="cluv-compare-col">
                    <span className="cluv-compare-label">Terkini</span>
                    <div className="cluv-score-ring is-sm">
                      <svg className="cluv-score-svg" viewBox="0 0 80 80">
                        <circle className="cluv-score-bg-circle" cx="40" cy="40" r="34" strokeWidth="7" />
                        <circle
                          className="cluv-score-fg-circle is-optimal"
                          cx="40"
                          cy="40"
                          r="34"
                          strokeWidth="7"
                          strokeDasharray={213.6}
                          strokeDashoffset={213.6 - (213.6 * Math.min(latestScan.score, 100)) / 100}
                        />
                      </svg>
                      <div className="cluv-score-center">
                        <span className="cluv-score-val">{latestScan.score}</span>
                        <span className="cluv-score-max">/100</span>
                      </div>
                    </div>
                    <span className="cluv-compare-date">
                      {new Date(latestScan.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                </div>

                {/* Insight Ringkas Transformasi */}
                <p className="cluv-body cluv-mt-4 cluv-line-relaxed cluv-text-muted">
                  {deltaScore > 0
                    ? 'Skin barrier menunjukkan tren penguatan positif dibanding baseline awal. Lanjutkan konsistensi hidrasi dan perlindungan UV harian.'
                    : deltaScore === 0
                    ? 'Kondisi kulit terpantau berada pada tingkat ketahanan yang stabil dan terjaga optimal. Tidak ditemukan anomali iritasi.'
                    : 'Terdeteksi penurunan skor minor. Pastikan tidak over-exfoliating dan perkuat nutrisi ceramide pada rutinitas malam.'}
                </p>
              </div>
            ) : (
              <div className="cluv-text-center cluv-py-6">
                <HeartPulse size={32} strokeWidth={1.5} className="cluv-text-muted cluv-mx-auto" />
                <h4 className="cluv-title-card cluv-mt-2">Butuh Minimal 2 Scan</h4>
                <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-empty-desc">
                  Lakukan pemindaian wajah kedua di hari berbeda untuk membuka komparasi transformasi sebelum &amp; sesudah perawatan.
                </p>
                <Button variant="primary" size="sm" iconLeft={<ScanFace size={15} />} to="/face-scan" className="cluv-mt-4">
                  Pindai Wajah Sekarang
                </Button>
              </div>
            )}
          </div>

          <div className="cluv-bento-footer">
            <span className="cluv-caption cluv-text-muted">
              {faceTrend.length > 0 ? `${faceTrend.length} titik data observasi tersimpan` : 'Belum ada data'}
            </span>
            <Button variant="ghost" size="sm" iconRight={<ChevronRight size={14} />} to="/scan-history">
              Buka Riwayat Lengkap
            </Button>
          </div>
        </section>

        {/* Kolom Kanan: Skinsistant AI Smart Briefing */}
        <section className="cluv-bento-card cluv-circadian-card">
          <div className="cluv-bento-header is-inline">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm is-purple">
                <Bot size={18} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">Skinsistant AI Coach</span>
              <h2 className="cluv-title-card">Fokus Sirkadian</h2>
            </div>
          </div>

          <div className="cluv-bento-body">
            {/* Sirkadian Phase Box */}
            <div className={`cluv-circadian-phase ${isNight ? 'is-night' : 'is-day'} cluv-mt-5`}>
              <div className="cluv-circadian-phase-icon">
                {isNight ? <Moon size={18} /> : <SunMedium size={18} />}
              </div>
              <div>
                <h3 className="cluv-circadian-phase-title">
                  {isNight ? 'Fase Regenerasi Seluler (Malam)' : 'Fase Pertahanan Aktif (Siang)'}
                </h3>
                <p className="cluv-circadian-phase-desc">
                  {isNight
                    ? 'Sintesis kolagen dan pemulihan mikrolesi kulit memuncak saat tidur. Nutrisi skin barrier dengan hidrasi kaya lipid.'
                    : 'Kulit aktif memblokir radikal bebas dan radiasi UV. Pastikan re-apply sunscreen dan hindari iritasi aktif berlebih.'}
                </p>
              </div>
            </div>

            {/* 1-Tap AI Action Tiles */}
            <div className="cluv-mt-5">
              <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">Konsultasi AI Instan</span>
              <div className="cluv-action-tile-group cluv-mt-3">
                {isNight ? (
                  <>
                    <button
                      onClick={() => navigate('/chatbot?q=' + encodeURIComponent('Bagaimana urutan layering skincare malam yang aman untuk skin barrier?'))}
                      className="cluv-action-tile"
                    >
                      <span>🌙 Urutan layering produk malam ini?</span>
                      <ChevronRight size={14} />
                    </button>
                    <button
                      onClick={() => navigate('/chatbot?q=' + encodeURIComponent('Apakah aman menggunakan bahan aktif seperti retinol malam ini?'))}
                      className="cluv-action-tile"
                    >
                      <span>💧 Aturan pakai bahan aktif malam?</span>
                      <ChevronRight size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => navigate('/chatbot?q=' + encodeURIComponent('Bagaimana cara re-apply sunscreen yang tepat di siang hari?'))}
                      className="cluv-action-tile"
                    >
                      <span>☀️ Cara re-apply sunscreen siang ini?</span>
                      <ChevronRight size={14} />
                    </button>
                    <button
                      onClick={() => navigate('/chatbot?q=' + encodeURIComponent('Bahan skincare apa yang melindungi kulit dari polusi dan radiasi UV?'))}
                      className="cluv-action-tile"
                    >
                      <span>🛡️ Proteksi antioksidan di siang hari?</span>
                      <ChevronRight size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="cluv-bento-footer">
            <Button
              variant="outline"
              size="sm"
              block
              iconLeft={<Bot size={15} />}
              iconRight={<ChevronRight size={14} />}
              to="/chatbot"
            >
              Buka Chat Skinsistant AI
            </Button>
          </div>
        </section>
      </div>

      {/* =====================================================================
          BOTTOM SHEET: SEMUA LAYANAN (Gojek-Style Service Drawer)
          ===================================================================== */}
      <BottomSheet
        isOpen={isMoreSheetOpen}
        onClose={() => setIsMoreSheetOpen(false)}
        title="Semua Layanan"
        subtitle="Akses cepat seluruh fitur & pengaturan Skincluv"
      >
        <div className="cluv-sheet-menu-container">
          {/* Grup 1: Pemindaian & Analisis AI */}
          <div className="cluv-sheet-menu-group">
            <h4 className="cluv-sheet-group-title">Pemindaian & Analisis AI</h4>
            <div className="cluv-sheet-menu-list">
              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/face-scan')
                }}
              >
                <div className="cluv-sheet-menu-icon is-teal">
                  <ScanFace size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Scan Wajah AI</span>
                  <span className="cluv-sheet-menu-desc">Analisis kondisi skin barrier & skor kulit</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/ingredient-scan')
                }}
              >
                <div className="cluv-sheet-menu-icon is-blue">
                  <FlaskConical size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Scan Komposisi Lab</span>
                  <span className="cluv-sheet-menu-desc">Cek kecocokan bahan & komedogenik</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/missions')
                }}
              >
                <div className="cluv-sheet-menu-icon is-amber">
                  <Sparkles size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                    <span className="cluv-sheet-menu-name">Misi Glow Harian</span>
                    {dailyMissions.some((m) => !m.is_completed) && (
                      <span className="cluv-badge is-teal is-sm">
                        {dailyMissions.filter((m) => !m.is_completed).length} aktif
                      </span>
                    )}
                  </div>
                  <span className="cluv-sheet-menu-desc">Selesaikan rutinitas & raih AI Credits</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/chatbot')
                }}
              >
                <div className="cluv-sheet-menu-icon is-purple">
                  <Bot size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Skinsistant AI</span>
                  <span className="cluv-sheet-menu-desc">Konsultasi interaktif & panduan skincare</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/scan-history')
                }}
              >
                <div className="cluv-sheet-menu-icon is-rose">
                  <CalendarDays size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Riwayat Scan</span>
                  <span className="cluv-sheet-menu-desc">Grafik perkembangan & log pemindaian</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>
            </div>
          </div>

          {/* Grup 2: Paket, Tagihan & Saldo */}
          <div className="cluv-sheet-menu-group">
            <h4 className="cluv-sheet-group-title">Paket, Tagihan & Saldo</h4>
            <div className="cluv-sheet-menu-list">
              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/pricing')
                }}
              >
                <div className="cluv-sheet-menu-icon is-emerald">
                  <ShieldCheck size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Paket Akses & Kuota</span>
                  <span className="cluv-sheet-menu-desc">Kelola paket Pro Club & tambah kuota AI</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/coin-history')
                }}
              >
                <div className="cluv-sheet-menu-icon is-indigo">
                  <Zap size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Riwayat AI Credits</span>
                  <span className="cluv-sheet-menu-desc">Mutasi saldo AI Credits masuk & terpakai</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/transactions')
                }}
              >
                <div className="cluv-sheet-menu-icon is-slate">
                  <Receipt size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Riwayat Tagihan</span>
                  <span className="cluv-sheet-menu-desc">Daftar transaksi pembayaran & invoice Tripay</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>
            </div>
          </div>

          {/* Grup 3: Profil & Dukungan */}
          <div className="cluv-sheet-menu-group">
            <h4 className="cluv-sheet-group-title">Profil & Dukungan</h4>
            <div className="cluv-sheet-menu-list">
              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/profile/skin')
                }}
              >
                <div className="cluv-sheet-menu-icon is-teal">
                  <UserCheck size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Profil Kondisi Kulit</span>
                  <span className="cluv-sheet-menu-desc">Kuesioner jenis kulit & preferensi analisis</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/privacy-center')
                }}
              >
                <div className="cluv-sheet-menu-icon is-blue">
                  <Shield size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Pusat Privasi & Data</span>
                  <span className="cluv-sheet-menu-desc">Kendali consent biometrik & UU PDP</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/faq')
                }}
              >
                <div className="cluv-sheet-menu-icon is-amber">
                  <CircleHelp size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Pusat Bantuan & FAQ</span>
                  <span className="cluv-sheet-menu-desc">Pertanyaan umum seputar fitur & akun</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>

              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => {
                  setIsMoreSheetOpen(false)
                  navigate('/download')
                }}
              >
                <div className="cluv-sheet-menu-icon is-purple">
                  <Smartphone size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Unduh Aplikasi Android</span>
                  <span className="cluv-sheet-menu-desc">Akses kamera native & instal file APK</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}

