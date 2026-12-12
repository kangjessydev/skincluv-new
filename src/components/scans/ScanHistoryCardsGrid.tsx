// src/components/scans/ScanHistoryCardsGrid.tsx
// Cluv Bento cards grid for Face & Ingredient scan history (loading, error retry, zero/null safe).

import { Calendar, FlaskConical, ScanFace, Sparkles } from 'lucide-react'
import type { FaceScan, IngredientScan } from '@/types/database'
import { Alert, Badge, Button, Card } from '@/components/ui'
import {
  formatCompactScanDate,
  getFaceScanCardMeta,
  getIngredientScanCardMeta,
  type ScanHistoryTab,
} from '@/utils/scanHistoryHelpers'

export interface ScanHistoryCardsGridProps {
  activeTab: ScanHistoryTab
  loading: boolean
  errorMsg: string | null
  totalFaceCount: number
  totalIngCount: number
  latestFaceId?: string
  latestIngId?: string
  filteredFaceScans: FaceScan[]
  filteredIngScans: IngredientScan[]
  onRetry: () => void
  onResetSearchAndFilter: () => void
  onSelectFaceScan: (scan: FaceScan) => void
  onSelectIngScan: (ing: IngredientScan) => void
}

export function ScanHistoryCardsGrid({
  activeTab,
  loading,
  errorMsg,
  totalFaceCount,
  totalIngCount,
  latestFaceId,
  latestIngId,
  filteredFaceScans,
  filteredIngScans,
  onRetry,
  onResetSearchAndFilter,
  onSelectFaceScan,
  onSelectIngScan,
}: ScanHistoryCardsGridProps) {
  if (loading) {
    return (
      <Card>
        <div className="cluv-flex-col cluv-items-center cluv-text-center cluv-py-8 cluv-gap-3">
          <div className="cluv-spinner" aria-hidden="true" />
          <p className="cluv-body cluv-text-muted cluv-m-0">
            Memuat rekam jejak riwayat analisis…
          </p>
        </div>
      </Card>
    )
  }

  return (
    <div className="cluv-flex-col cluv-gap-4">
      {errorMsg && (
        <Alert variant="danger" title="Gagal memuat sebagian riwayat">
          <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-flex-wrap cluv-gap-2">
            <span>{errorMsg}</span>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Coba Lagi
            </Button>
          </div>
        </Alert>
      )}

      {activeTab === 'face' ? (
        filteredFaceScans.length === 0 ? (
          <Card>
            <div className="cluv-flex-col cluv-items-center cluv-text-center cluv-py-8 cluv-gap-3">
              <div className="cluv-card-icon-wrap is-xl is-teal">
                <ScanFace size={36} />
              </div>
              <h2 className="cluv-title-card cluv-m-0">
                {totalFaceCount === 0
                  ? 'Belum Ada Riwayat Scan Wajah'
                  : 'Tidak Ditemukan Riwayat yang Sesuai'}
              </h2>
              <p className="cluv-body cluv-text-muted cluv-max-w-md cluv-m-0">
                {totalFaceCount === 0
                  ? 'Kamu belum melakukan pemindaian wajah. Mulai sekarang untuk melacak kondisi kulitmu secara berkala.'
                  : 'Coba ubah kata kunci pencarian atau reset filter untuk melihat data riwayat lainnya.'}
              </p>
              {totalFaceCount === 0 ? (
                <Button
                  variant="primary"
                  size="md"
                  iconLeft={<Sparkles size={16} />}
                  to="/face-scan"
                >
                  Mulai Face Scan Pertama
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={onResetSearchAndFilter}>
                  Reset Filter
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <div className="cluv-grid cols-2 cluv-gap-4">
            {filteredFaceScans.map((scan) => {
              const meta = getFaceScanCardMeta(scan)
              return (
                <div
                  key={scan.id}
                  className="cluv-card is-compact is-interactive cluv-flex-col cluv-gap-2.5"
                  onClick={() => onSelectFaceScan(scan)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectFaceScan(scan)
                    }
                  }}
                >
                  <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-gap-2">
                    <span className="cluv-scan-meta-date">
                      <Calendar size={13} className="cluv-text-muted cluv-flex-shrink-0" />
                      <span>{formatCompactScanDate(scan.created_at)}</span>
                    </span>
                    {scan.id === latestFaceId && (
                      <Badge variant="teal" size="sm">
                        Terbaru
                      </Badge>
                    )}
                  </div>

                  <div className="cluv-flex-row cluv-items-start cluv-gap-3">
                    <div className={`cluv-score-badge ${meta.badgeClass} cluv-tabular-nums`}>
                      <span className="cluv-score-badge-val">{meta.numericScore ?? '-'}</span>
                      <span className="cluv-score-badge-label">Skor</span>
                    </div>

                    <div className="cluv-flex-col cluv-gap-1 cluv-flex-1 cluv-min-w-0">
                      <h3 className="cluv-title-card is-sm cluv-m-0 cluv-line-clamp-1">
                        {scan.skin_status_title || 'Analisis Kondisi Kulit'}
                      </h3>
                      <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-line-clamp-2">
                        {scan.analysis_notes || 'Hasil pemetaan kondisi kulit mandiri.'}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : filteredIngScans.length === 0 ? (
        <Card>
          <div className="cluv-flex-col cluv-items-center cluv-text-center cluv-py-8 cluv-gap-3">
            <div className="cluv-card-icon-wrap is-xl is-teal">
              <FlaskConical size={36} />
            </div>
            <h2 className="cluv-title-card cluv-m-0">
              {totalIngCount === 0
                ? 'Belum Ada Riwayat Formula Skincare'
                : 'Tidak Ditemukan Produk yang Sesuai'}
            </h2>
            <p className="cluv-body cluv-text-muted cluv-max-w-md cluv-m-0">
              {totalIngCount === 0
                ? 'Periksa profil komposisi pembersih, toner, atau serum harianmu untuk mengetahui kesesuaiannya dengan kulitmu.'
                : 'Coba ubah kata kunci pencarian atau reset filter untuk melihat data riwayat lainnya.'}
            </p>
            {totalIngCount === 0 ? (
              <Button
                variant="primary"
                size="md"
                iconLeft={<FlaskConical size={16} />}
                to="/ingredient-scan"
              >
                Scan Komposisi Produk Pertama
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={onResetSearchAndFilter}>
                Reset Filter
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="cluv-grid cols-2 cluv-gap-4">
          {filteredIngScans.map((ing) => {
            const meta = getIngredientScanCardMeta(ing)
            return (
              <div
                key={ing.id}
                className="cluv-card is-compact is-interactive cluv-flex-col cluv-gap-2.5"
                onClick={() => onSelectIngScan(ing)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectIngScan(ing)
                  }
                }}
              >
                <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-gap-2">
                  <span className="cluv-scan-meta-date">
                    <Calendar size={13} className="cluv-text-muted cluv-flex-shrink-0" />
                    <span>{formatCompactScanDate(ing.created_at)}</span>
                  </span>
                  {ing.id === latestIngId && (
                    <Badge variant="teal" size="sm">
                      Terbaru
                    </Badge>
                  )}
                </div>

                <div className="cluv-flex-row cluv-items-start cluv-gap-3">
                  <div className={`cluv-score-badge ${meta.badgeClass} cluv-tabular-nums`}>
                    <span className="cluv-score-badge-val">{meta.numericScore ?? '-'}</span>
                    <span className="cluv-score-badge-label">Skor</span>
                  </div>

                  <div className="cluv-flex-col cluv-gap-1 cluv-flex-1 cluv-min-w-0">
                    <h3 className="cluv-title-card is-sm cluv-m-0 cluv-line-clamp-1">
                      {ing.product_name}
                    </h3>
                    <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-line-clamp-2">
                      {ing.brand ? `Brand: ${ing.brand} • ` : ''}
                      {meta.summaryCopy}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
