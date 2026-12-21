// src/components/scans/ScanHistoryCardsGrid.tsx
// Bento cards grid for Face & Ingredient scan history (loading, error retry, zero/null safe).

import { Calendar, FlaskConical, Loader2, ScanFace, Sparkles } from 'lucide-react'
import type { FaceScan, IngredientScan } from '@/types/database'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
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

function getScoreTileClass(badgeClass: string) {
  if (badgeClass === 'is-optimal' || badgeClass === 'is-teal' || badgeClass === 'is-safe') {
    return 'border-brand-line bg-brand-soft text-brand-foreground'
  }
  if (badgeClass === 'is-alert' || badgeClass === 'is-danger' || badgeClass === 'is-rose') {
    return 'border-destructive/30 bg-danger-soft text-destructive'
  }
  return 'border-gold-line bg-gold-soft text-gold'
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
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Memuat rekam jejak riwayat analisis…</p>
        </div>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {errorMsg && (
        <Alert variant="danger" title="Gagal memuat sebagian riwayat">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-primary">
                <ScanFace className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-foreground">
                {totalFaceCount === 0
                  ? 'Belum Ada Riwayat Scan Wajah'
                  : 'Tidak Ditemukan Riwayat yang Sesuai'}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                {totalFaceCount === 0
                  ? 'Kamu belum melakukan pemindaian wajah. Mulai sekarang untuk melacak kondisi kulitmu secara berkala.'
                  : 'Coba ubah kata kunci pencarian atau reset filter untuk melihat data riwayat lainnya.'}
              </p>
              {totalFaceCount === 0 ? (
                <Button
                  variant="primary"
                  size="md"
                  iconLeft={<Sparkles className="h-4 w-4" aria-hidden="true" />}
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
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredFaceScans.map((scan) => {
              const meta = getFaceScanCardMeta(scan)
              return (
                <Card
                  key={scan.id}
                  size="sm"
                  interactive
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectFaceScan(scan)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectFaceScan(scan)
                    }
                  }}
                  className="flex cursor-pointer flex-col gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{formatCompactScanDate(scan.created_at)}</span>
                    </span>
                    {scan.id === latestFaceId && (
                      <Badge variant="brand" size="sm">
                        Terbaru
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border tabular-nums',
                        getScoreTileClass(meta.badgeClass)
                      )}
                    >
                      <span className="text-lg font-extrabold leading-none">
                        {meta.numericScore ?? '-'}
                      </span>
                      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                        Skor
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="line-clamp-1 text-sm font-bold text-foreground">
                        {scan.skin_status_title || 'Analisis Kondisi Kulit'}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {scan.analysis_notes || 'Hasil pemetaan kondisi kulit mandiri.'}
                      </p>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )
      ) : filteredIngScans.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-line bg-brand-soft text-primary">
              <FlaskConical className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              {totalIngCount === 0
                ? 'Belum Ada Riwayat Formula Skincare'
                : 'Tidak Ditemukan Produk yang Sesuai'}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              {totalIngCount === 0
                ? 'Periksa profil komposisi pembersih, toner, atau serum harianmu untuk mengetahui kesesuaiannya dengan kulitmu.'
                : 'Coba ubah kata kunci pencarian atau reset filter untuk melihat data riwayat lainnya.'}
            </p>
            {totalIngCount === 0 ? (
              <Button
                variant="primary"
                size="md"
                iconLeft={<FlaskConical className="h-4 w-4" aria-hidden="true" />}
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
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredIngScans.map((ing) => {
            const meta = getIngredientScanCardMeta(ing)
            return (
              <Card
                key={ing.id}
                size="sm"
                interactive
                role="button"
                tabIndex={0}
                onClick={() => onSelectIngScan(ing)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectIngScan(ing)
                  }
                }}
                className="flex cursor-pointer flex-col gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{formatCompactScanDate(ing.created_at)}</span>
                  </span>
                  {ing.id === latestIngId && (
                    <Badge variant="brand" size="sm">
                      Terbaru
                    </Badge>
                  )}
                </div>

                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border tabular-nums',
                      getScoreTileClass(meta.badgeClass)
                    )}
                  >
                    <span className="text-lg font-extrabold leading-none">
                      {meta.numericScore ?? '-'}
                    </span>
                    <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                      Skor
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="line-clamp-1 text-sm font-bold text-foreground">
                      {ing.product_name}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {ing.brand ? `Brand: ${ing.brand} • ` : ''}
                      {meta.summaryCopy}
                    </p>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
