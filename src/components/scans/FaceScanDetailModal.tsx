// src/components/scans/FaceScanDetailModal.tsx
// Defensible, 100% Pure Cluv Framework Modal for Face Scan History
// Compliance: Invariant 9 (is_repeat), Invariant 13 (Defensible claims), Invariant 19 (Non-therapeutic)

import {
  Sparkles,
  ShieldCheck,
  Layers,
  Target,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import type { FaceScan } from '@/types/database'
import { Badge, BottomSheet, ScoreRing } from '@/components/ui'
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
      const parsed = JSON.parse(raw)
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
    <BottomSheet
      isOpen={Boolean(scan)}
      onClose={onClose}
      title={scan.skin_status_title || 'Laporan Analisis Kondisi Kulit'}
      className="is-report-modal"
    >
      <div className="cluv-flex-col cluv-gap-4">
        <div className="cluv-scan-meta-row">
          <span className="cluv-scan-meta-item">
            <Calendar size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>{formattedDateTime}</span>
          </span>
          <span className="cluv-scan-meta-item">
            <ShieldCheck size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>{band.label}</span>
          </span>
          <span className="cluv-scan-meta-item">
            <Sparkles size={13} className="cluv-text-muted cluv-flex-shrink-0" />
            <span>Tipe: {String(scan.skin_type || 'Normal').toUpperCase()}</span>
          </span>
          {scan.is_repeat === true && (
            <Badge variant="slate" size="sm">
              Pemindaian Ulang
            </Badge>
          )}
        </div>

        <div className="cluv-card is-compact cluv-flex-row cluv-items-center cluv-gap-4 cluv-flex-wrap">
          <ScoreRing score={numericScore} variant={band.ringVariant} size="lg" />

          <div className="cluv-flex-col cluv-gap-2.5 cluv-flex-1 cluv-report-meta-col">
            <div className="cluv-caption cluv-text-muted cluv-flex-row cluv-items-center cluv-gap-1.5">
              <ShieldCheck size={14} className="cluv-text-teal cluv-flex-shrink-0" />
              <span className="cluv-font-semibold">Observasi Visual Terarsip</span>
            </div>
            {scan.analysis_notes && (
              <div className="cluv-summary-box">
                <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-report-notes-text">
                  {scan.analysis_notes}
                </p>
              </div>
            )}
          </div>
        </div>

        {parsedAreas.length > 0 && (
          <div className="cluv-flex-col cluv-gap-3">
            <h4 className="cluv-title-card is-sm cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0 cluv-tabular-nums">
              <Layers size={14} className="cluv-text-teal cluv-flex-shrink-0" />
              <span>Evaluasi Kondisi Kulit Per Area ({parsedAreas.length} Area)</span>
            </h4>

            <div className="cluv-flex-col cluv-gap-2.5">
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
                    className={`cluv-card is-area-card ${isAreaOpt ? 'is-optimal' : 'is-alert'}`}
                  >
                    <div className="cluv-area-card-header">
                      <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                        <Target
                          size={16}
                          className={isAreaOpt ? 'cluv-text-teal' : 'cluv-text-gold'}
                        />
                        <h5 className="cluv-font-bold cluv-text-dark cluv-m-0 cluv-report-subhead">
                          {area.area_name || area.name || `Area ${aIdx + 1}`}
                        </h5>
                      </div>
                      <Badge variant={isAreaOpt ? 'teal' : 'gold'} size="sm" className="cluv-tabular-nums">
                        {areaScore !== null ? `${statusLabel} • ${areaScore}` : statusLabel}
                      </Badge>
                    </div>

                    {area.finding && (
                      <div className="cluv-flex-col cluv-gap-1.5">
                        <span className="cluv-caption cluv-font-bold cluv-text-dark">
                          Hasil Observasi
                        </span>
                        <p className="cluv-text-muted cluv-m-0 cluv-report-body-text">
                          {area.finding}
                        </p>
                      </div>
                    )}

                    {area.action_plan && (
                      <div className="cluv-summary-box cluv-flex-col cluv-gap-1.5 cluv-mt-1">
                        <span className="cluv-caption cluv-font-bold cluv-text-teal cluv-flex-row cluv-items-center cluv-gap-1.5">
                          <CheckCircle2 size={14} className="cluv-flex-shrink-0" />
                          <span>Rencana Perawatan</span>
                        </span>
                        <p className="cluv-text-dark cluv-m-0 cluv-report-body-text">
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
          <div className="cluv-flex-col cluv-gap-2.5">
            <h4 className="cluv-font-bold cluv-text-dark cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0 cluv-report-subhead">
              <CheckCircle2 size={16} className="cluv-text-gold cluv-flex-shrink-0" />
              <span>Saran Rutinitas &amp; Tips Mandiri</span>
            </h4>

            <div className="cluv-grid cols-1 cluv-gap-2.5">
              {tipsDo.length > 0 && (
                <div className="cluv-card-note">
                  <div className="cluv-flex-col cluv-gap-1.5 cluv-w-full">
                    <span className="cluv-caption cluv-font-bold cluv-text-teal">
                      Rekomendasi Rutin:
                    </span>
                    <ul className="cluv-list-bullet cluv-text-muted cluv-report-body-text">
                      {tipsDo.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {tipsReduce.length > 0 && (
                <div className="cluv-card-note is-gold">
                  <div className="cluv-flex-col cluv-gap-1.5 cluv-w-full">
                    <span className="cluv-caption cluv-font-bold cluv-text-gold">
                      Kurangi Frekuensi:
                    </span>
                    <ul className="cluv-list-bullet cluv-text-muted cluv-report-body-text">
                      {tipsReduce.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {tipsAvoid.length > 0 && (
                <div className="cluv-card-note is-rose">
                  <div className="cluv-flex-col cluv-gap-1.5 cluv-w-full">
                    <span className="cluv-caption cluv-font-bold cluv-text-danger">Hindari:</span>
                    <ul className="cluv-list-bullet cluv-text-muted cluv-report-body-text">
                      {tipsAvoid.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="cluv-alert is-neutral is-sm cluv-mt-1">
          <ShieldCheck size={16} className="cluv-alert-icon cluv-flex-shrink-0" />
          <div className="cluv-alert-content">
            <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-report-disclaimer-text">
              Evaluasi ini adalah pemetaan observasi visual mandiri berbasis AI dan bukan pengganti
              konsultasi dokter spesialis kulit.
            </p>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
