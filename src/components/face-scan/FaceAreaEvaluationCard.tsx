// src/components/face-scan/FaceAreaEvaluationCard.tsx
// Stage 3 interactive 3-zone evaluation tabs with honest empty-state (no fabricated areas).

import { Badge } from '@/components/ui'
import type { AreaEvaluation } from '@/utils/faceScanHelpers'

export interface FaceAreaEvaluationCardProps {
  areaEvaluations: AreaEvaluation[]
  selectedAreaId: string
  onSelectArea: (areaId: string) => void
}

export function FaceAreaEvaluationCard({
  areaEvaluations,
  selectedAreaId,
  onSelectArea,
}: FaceAreaEvaluationCardProps) {
  const activeArea = areaEvaluations.find((a) => a.id === selectedAreaId) ?? areaEvaluations[0] ?? null

  return (
    <section className="cluv-card cluv-gap-4">
      <div>
        <h3 className="cluv-title-card cluv-m-0">Evaluasi Kondisi Per Area Wajah</h3>
        <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-m-0">
          Pilih area untuk melihat temuan observasi visual dan rencana perawatannya
        </p>
      </div>

      {areaEvaluations.length === 0 || !activeArea ? (
        <p className="cluv-caption cluv-text-muted cluv-m-0">
          Rincian observasi per zona wajah belum tersedia pada respons pemindaian ini.
        </p>
      ) : (
        <>
          <div className="cluv-chip-group">
            {areaEvaluations.map((area) => {
              const isSelected = activeArea.id === area.id
              const cleanName = area.area_name.split(' (')[0]
              return (
                <button
                  type="button"
                  key={area.id}
                  className={`cluv-chip cluv-flex-1 cluv-justify-center ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onSelectArea(area.id)}
                >
                  <span>{cleanName}</span>
                  <span className="cluv-caption cluv-font-bold cluv-tabular-nums">
                    ({area.score})
                  </span>
                </button>
              )
            })}
          </div>

          <div className="cluv-flex-col cluv-gap-3 cluv-mt-1 cluv-animate-fade">
            <div className="cluv-flex-row cluv-justify-between cluv-items-center">
              <h4 className="cluv-title-card cluv-m-0 cluv-scan-area-title">{activeArea.area_name}</h4>
              <Badge
                variant={activeArea.status === 'Optimal' ? 'teal' : 'gold'}
                size="sm"
                className="cluv-tabular-nums"
              >
                {activeArea.status} ({activeArea.score}/100)
              </Badge>
            </div>

            <div className="cluv-area-box">
              <span className="cluv-caption cluv-font-bold cluv-text-teal">Hasil Observasi:</span>
              <p className="cluv-body cluv-m-0 cluv-mt-1">{activeArea.finding}</p>
            </div>

            <div className="cluv-area-box is-analogy">
              <span className="cluv-caption cluv-font-bold cluv-text-gold">
                Penjelasan Sederhana:
              </span>
              <p className="cluv-body cluv-m-0 cluv-mt-1">{activeArea.analogy}</p>
            </div>

            <div className="cluv-area-box is-action">
              <span className="cluv-caption cluv-font-bold cluv-text-teal">Rencana Tindakan:</span>
              <p className="cluv-body cluv-m-0 cluv-mt-1">{activeArea.action_plan}</p>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
