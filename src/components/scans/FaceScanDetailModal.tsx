// src/components/scans/FaceScanDetailModal.tsx
// Defensible, Tailwind v4 + unified <Modal> for Face Scan History
// Compliance: Invariant 9 (is_repeat), Invariant 13 (Defensible claims), Invariant 19 (Non-therapeutic)

import { Calendar, CheckCircle2, Layers, ShieldCheck, Sparkles, Target } from 'lucide-react'
import type { FaceScan } from '@/types/database'
import { Alert, Badge, Card, Modal, ScoreRing } from '@/components/ui'
import { cn } from '@/lib/utils'
import { getSkinScoreBand } from '@/utils/faceScanHelpers'

interface FaceScanDetailModalProps {
  scan: FaceScan | null
  onClose: () => void
}

interface ParsedAreaEvaluation {
  area_name?: string
  name?: string
  score?: number | null
  status?: string
  finding?: string
  action_plan?: string
}

interface ParsedRawFaceResponse {
  area_evaluations?: ParsedAreaEvaluation[]
  tips_do?: unknown
  tips_reduce?: unknown
  tips_avoid?: unknown
  personal_tips?: {
    do?: unknown
    reduce?: unknown
    avoid?: unknown
  }
}

function parseRawFaceResponse(raw: FaceScan['raw_ai_response']): ParsedRawFaceResponse {
  if (!raw) return {}
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? (parsed as ParsedRawFaceResponse) : {}
    } catch {
      return {}
    }
  }
  return typeof raw === 'object' ? (raw as ParsedRawFaceResponse) : {}
}

function pickTips(primary: unknown, fallback: unknown): string[] {
  const arr = Array.isArray(primary) ? primary : Array.isArray(fallback) ? fallback : []
  return arr.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

export default function FaceScanDetailModal({ scan, onClose }: FaceScanDetailModalProps) {
  if (!scan) return null

  const rawResponse = parseRawFaceResponse(scan.raw_ai_response)
  const parsedAreas: ParsedAreaEvaluation[] =
    Array.isArray(scan.area_evaluations) && scan.area_evaluations.length > 0
      ? (scan.area_evaluations as unknown as ParsedAreaEvaluation[])
      : Array.isArray(rawResponse.area_evaluations)
        ? rawResponse.area_evaluations
        : []

  const tipsDo = pickTips(rawResponse.tips_do, rawResponse.personal_tips?.do)
  const tipsReduce = pickTips(rawResponse.tips_reduce, rawResponse.personal_tips?.reduce)
  const tipsAvoid = pickTips(rawResponse.tips_avoid, rawResponse.personal_tips?.avoid)

  const hasScore = typeof scan.overall_score === 'number' && Number.isFinite(scan.overall_score)
  const numericScore = hasScore ? Math.min(100, Math.max(0, Math.round(scan.overall_score))) : null
  const band = getSkinScoreBand(numericScore ?? undefined)

  const dateObj = new Date(scan.created_at)
  const formattedDateTime = Number.isNaN(dateObj.getTime())
    ? '-'
    : `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()} ${String(dateObj.getHours()).padStart(2, '0')}.${String(dateObj.getMinutes()).padStart(2, '0')}`

  return (
    <Modal
      open={Boolean(scan)}
      onClose={onClose}
      size="lg"
      title={scan.skin_status_title || 'Laporan Analisis Kondisi Kulit'}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{formattedDateTime}</span>
          </span>
          <Badge variant="brand" size="sm" icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}>
            {band.label}
          </Badge>
          <Badge variant="secondary" size="sm" icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}>
            Tipe: {String(scan.skin_type || 'Normal').toUpperCase()}
          </Badge>
          {scan.is_repeat === true && (
            <Badge variant="outline" size="sm">
              Pemindaian Ulang
            </Badge>
          )}
        </div>

        <Card size="sm" className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <ScoreRing score={numericScore} variant={band.ringVariant} size="lg" />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Observasi Visual Terarsip</span>
            </div>
            {scan.analysis_notes && (
              <p className="rounded-xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                {scan.analysis_notes}
              </p>
            )}
          </div>
        </Card>

        {parsedAreas.length > 0 && (
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 text-sm font-bold text-foreground tabular-nums">
              <Layers className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Evaluasi Kondisi Kulit Per Area ({parsedAreas.length} Area)</span>
            </h4>

            <div className="flex flex-col gap-2.5">
              {parsedAreas.map((area, aIdx) => {
                const hasAreaScore = typeof area.score === 'number' && Number.isFinite(area.score)
                const areaScore = hasAreaScore
                  ? Math.min(100, Math.max(0, Math.round(area.score as number)))
                  : null
                const isAreaOpt = areaScore !== null && areaScore >= 80
                const statusLabel = area.status || (isAreaOpt ? 'Optimal' : 'Perlu Perhatian')

                return (
                  <div
                    key={`${area.area_name || area.name || 'area'}-${aIdx}`}
                    className={cn(
                      'space-y-2 rounded-xl border p-3.5',
                      isAreaOpt ? 'border-brand-line/80 bg-brand-soft/30' : 'border-gold-line bg-gold-soft/35'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Target
                          className={cn('h-4 w-4 shrink-0', isAreaOpt ? 'text-primary' : 'text-gold')}
                          aria-hidden="true"
                        />
                        <h5 className="text-sm font-bold text-foreground">
                          {area.area_name || area.name || `Area ${aIdx + 1}`}
                        </h5>
                      </div>
                      <Badge variant={isAreaOpt ? 'brand' : 'gold'} size="sm" className="tabular-nums">
                        {areaScore !== null ? `${statusLabel} • ${areaScore}` : statusLabel}
                      </Badge>
                    </div>

                    {area.finding && (
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-foreground">Hasil Observasi</span>
                        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {area.finding}
                        </p>
                      </div>
                    )}

                    {area.action_plan && (
                      <div className="space-y-1 rounded-lg border border-border bg-card p-2.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Rencana Perawatan</span>
                        </span>
                        <p className="text-xs leading-relaxed text-foreground/85 sm:text-sm">
                          {area.action_plan}
                        </p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {(tipsDo.length > 0 || tipsReduce.length > 0 || tipsAvoid.length > 0) && (
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>Saran Rutinitas &amp; Tips Mandiri</span>
            </h4>

            <div className="grid grid-cols-1 gap-2.5">
              {tipsDo.length > 0 && (
                <div className="rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3.5">
                  <span className="block text-xs font-bold text-brand-foreground">
                    Rekomendasi Rutin:
                  </span>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                    {tipsDo.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              {tipsReduce.length > 0 && (
                <div className="rounded-xl border border-gold-line bg-gold-soft p-3.5">
                  <span className="block text-xs font-bold text-gold">Kurangi Frekuensi:</span>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                    {tipsReduce.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              {tipsAvoid.length > 0 && (
                <div className="rounded-xl border border-destructive/25 bg-danger-soft p-3.5">
                  <span className="block text-xs font-bold text-destructive">Hindari:</span>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                    {tipsAvoid.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        <Alert variant="info" icon={<ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}>
          Evaluasi ini adalah pemetaan observasi visual mandiri berbasis AI dan bukan pengganti
          konsultasi dokter spesialis kulit.
        </Alert>
      </div>
    </Modal>
  )
}
