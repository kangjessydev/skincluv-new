// src/components/dashboard/DashboardDesktopHero.tsx
// Desktop greeting header + split-hero Bento (Observasi Visual AI & Keamanan Komposisi).

import { useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  FlaskConical,
  MessageCircle,
  ScanFace,
  ShieldCheck,
  SunMedium,
} from 'lucide-react'
import { Badge, Button, EmptyFaceScan, ScoreRing, Skeleton, SkeletonText } from '@/components/ui'
import type { DashboardProductSummary, DashboardSkinAssessment } from '@/hooks/useDashboardData'
import {
  cleanStatusLabel,
  getStatusVariant,
  type EnvironmentalWeather,
} from '@/utils/dashboardHelpers'

export interface DashboardDesktopHeroProps {
  timeOfDay: string
  firstName: string
  todayFormatted: string
  weather: EnvironmentalWeather
  isNight: boolean
  loading: boolean
  skinAssessment?: DashboardSkinAssessment
  lastScanDate: string | null
  productSummary: DashboardProductSummary
}

export function DashboardDesktopHero({
  timeOfDay,
  firstName,
  todayFormatted,
  weather,
  isNight,
  loading,
  skinAssessment,
  lastScanDate,
  productSummary,
}: DashboardDesktopHeroProps) {
  const navigate = useNavigate()
  const statusVariant = getStatusVariant(skinAssessment?.latest_status)

  return (
    <>
      <header className="cluv-dashboard-header cluv-hide-mobile">
        <div className="cluv-header-top-row">
          <div>
            <h1 className="cluv-title-section">
              Selamat {timeOfDay}, {firstName} ✨
            </h1>
            <p className="cluv-subtitle cluv-mt-1">{todayFormatted}</p>
          </div>

          <div className="cluv-ambient-strip" aria-label="Kondisi Lingkungan Hari Ini">
            <Badge
              variant="gold"
              size="sm"
              icon={<SunMedium size={13} />}
              title="Ritme harian dan fokus paparan UV saat ini"
            >
              {weather.temp} · {weather.uvIndex}
            </Badge>
            <Badge
              variant="teal"
              size="sm"
              icon={<ShieldCheck size={13} />}
              title="Fokus perawatan kulit saat ini"
            >
              {isNight ? 'Fase Regenerasi Malam' : 'Proteksi UV Aktif'}
            </Badge>
          </div>
        </div>
      </header>

      <div className="cluv-bento-grid is-hero cluv-desktop-hero-section cluv-hide-mobile">
        <section className="cluv-bento-card">
          <div className="cluv-bento-header">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm">
                <ScanFace size={20} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">
                Observasi Visual AI
              </span>
              <h2 className="cluv-title-card">Kondisi Kulit Terkini</h2>
            </div>
            {skinAssessment?.has_face_scan && (
              <div className="cluv-bento-header-action">
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<ScanFace size={14} />}
                  to="/face-scan"
                >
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
                <ScoreRing
                  score={skinAssessment.latest_score}
                  variant={statusVariant}
                  size="md"
                  className="cluv-flex-shrink-0"
                />

                <div className="cluv-flex-1">
                  <div className="cluv-flex-row cluv-gap-2 cluv-items-center cluv-flex-wrap">
                    <Badge variant={statusVariant} dot size="sm">
                      {cleanStatusLabel(skinAssessment.latest_status)}
                    </Badge>
                    {skinAssessment.skin_type && (
                      <span className="cluv-badge is-slate is-sm">
                        Tipe: {skinAssessment.skin_type}
                      </span>
                    )}
                    {skinAssessment.trend_label && (
                      <span className="cluv-badge is-teal is-sm">{skinAssessment.trend_label}</span>
                    )}
                  </div>

                  <p className="cluv-body cluv-mt-3 cluv-line-relaxed cluv-text-muted cluv-desktop-note-clamp">
                    &ldquo;
                    {skinAssessment.analysis_notes ||
                      'Kondisi skin barrier terpantau terjaga. Pertahankan hidrasi harian dan proteksi UV.'}
                    &rdquo;
                  </p>

                  {lastScanDate && (
                    <span className="cluv-caption cluv-text-muted cluv-mt-2 cluv-block cluv-tabular-nums">
                      Analisis terakhir · {lastScanDate}
                    </span>
                  )}

                  <p className="cluv-micro cluv-text-muted cluv-mt-2">
                    Observasi visual kosmetik AI — bukan pengganti konsultasi dokter.
                  </p>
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
              <span className="cluv-caption cluv-text-muted">Diskusikan hasil pemetaan ini</span>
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

        <section className="cluv-bento-card">
          <div className="cluv-bento-header is-inline">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-sm is-blue">
                <FlaskConical size={20} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <span className="cluv-micro cluv-text-muted cluv-font-bold cluv-uppercase">
                Keamanan Skincare
              </span>
              <h2 className="cluv-title-card">Pemeriksaan Bahan</h2>
            </div>
          </div>

          <div className="cluv-bento-body">
            <div className="cluv-lab-metrics-strip">
              <span className="cluv-lab-metric-badge cluv-tabular-nums">
                Diuji: <strong>{productSummary.total_products_scanned}</strong>
              </span>
              <span className="cluv-lab-metric-badge is-teal cluv-tabular-nums">
                Sesuai: <strong>{productSummary.safe_products_count}</strong>
              </span>
              <span className="cluv-lab-metric-badge is-blue cluv-tabular-nums">
                Skor:{' '}
                <strong>
                  {productSummary.avg_safety_score !== null
                    ? `${productSummary.avg_safety_score}/100`
                    : '-'}
                </strong>
              </span>
            </div>

            <p className="cluv-body cluv-mt-4 cluv-line-relaxed">
              {productSummary.total_products_scanned > 0
                ? 'Produk skincare yang kamu pindai terpantau selaras dengan kebutuhan skin barrier. Pastikan urutan pemakaian dan kombinasi bahan aktif tetap nyaman di kulit.'
                : 'Pindai label komposisi produk (serum, toner, sunscreen) untuk mendeteksi bahan komedogenik atau berpotensi memicu sensitivitas.'}
            </p>
          </div>

          <div className="cluv-bento-footer">
            <span className="cluv-caption cluv-text-muted cluv-tabular-nums">
              {productSummary.total_products_scanned > 0
                ? `${productSummary.total_products_scanned} produk tercatat`
                : 'Belum ada produk'}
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
    </>
  )
}
