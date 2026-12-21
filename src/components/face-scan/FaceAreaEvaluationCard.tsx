// src/components/face-scan/FaceAreaEvaluationCard.tsx
// Stage 3 interactive 3-zone evaluation tabs with honest empty-state (no fabricated areas).

import { Badge, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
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
  const activeArea =
    areaEvaluations.find((a) => a.id === selectedAreaId) ?? areaEvaluations[0] ?? null

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-bold text-foreground">Evaluasi Kondisi Per Area Wajah</h3>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Pilih area untuk melihat temuan observasi visual dan rencana perawatannya
        </p>
      </div>

      {areaEvaluations.length === 0 || !activeArea ? (
        <p className="text-xs text-muted-foreground">
          Rincian observasi per zona wajah belum tersedia pada respons pemindaian ini.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {areaEvaluations.map((area) => {
              const isSelected = activeArea.id === area.id
              const cleanName = area.area_name.split(' (')[0]
              return (
                <button
                  type="button"
                  key={area.id}
                  aria-pressed={isSelected}
                  onClick={() => onSelectArea(area.id)}
                  className={cn(
                    'inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
                    isSelected
                      ? 'border-brand-line bg-brand-soft text-brand-foreground shadow-xs'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )}
                >
                  <span className="truncate">{cleanName}</span>
                  <span className="text-xs font-bold tabular-nums">({area.score})</span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-3 animate-in fade-in-0 duration-150">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-foreground sm:text-base">
                {activeArea.area_name}
              </h4>
              <Badge
                variant={activeArea.status === 'Optimal' ? 'brand' : 'gold'}
                size="sm"
                className="tabular-nums"
              >
                {activeArea.status} ({activeArea.score}/100)
              </Badge>
            </div>

            <div className="rounded-xl border border-brand-line/60 bg-brand-soft/40 p-3.5">
              <span className="block text-xs font-bold text-brand-foreground">Hasil Observasi:</span>
              <p className="mt-1 text-sm leading-relaxed text-foreground">{activeArea.finding}</p>
            </div>

            <div className="rounded-xl border border-gold-line bg-gold-soft p-3.5">
              <span className="block text-xs font-bold text-gold">Penjelasan Sederhana:</span>
              <p className="mt-1 text-sm leading-relaxed text-foreground">{activeArea.analogy}</p>
            </div>

            <div className="rounded-xl border border-border bg-muted/45 p-3.5">
              <span className="block text-xs font-bold text-brand-foreground">Rencana Tindakan:</span>
              <p className="mt-1 text-sm leading-relaxed text-foreground">
                {activeArea.action_plan}
              </p>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}
