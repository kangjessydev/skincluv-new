// src/components/widget/InChatRoutineCard.tsx
// Interactive AM/PM skincare routine checklist card rendered from validated artifact payload.

import { useState } from 'react'
import { CheckCircle2, Circle, Moon, Sun } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { RoutinePlanPayload } from './artifactTypes'

interface InChatRoutineCardProps {
  payload: RoutinePlanPayload
}

export default function InChatRoutineCard({ payload }: InChatRoutineCardProps) {
  const amSteps = Array.isArray(payload.am) ? payload.am : []
  const pmSteps = Array.isArray(payload.pm) ? payload.pm : []
  const [activeTab, setActiveTab] = useState<'am' | 'pm'>(amSteps.length > 0 ? 'am' : 'pm')
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>({})

  const visibleSteps = activeTab === 'am' ? amSteps : pmSteps

  const toggleStep = (order: number) => {
    const key = `${activeTab}-${order}`
    setCheckedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <Card size="sm" role="region" aria-label={payload.title} className="space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary"
            aria-hidden="true"
          >
            {activeTab === 'am' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </span>
          <h4 className="truncate text-sm font-bold text-foreground">{payload.title}</h4>
        </div>
        {payload.skin_type && (
          <Badge variant="brand" size="sm">
            {payload.skin_type}
          </Badge>
        )}
      </div>

      <div
        className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/70 p-1"
        role="tablist"
        aria-label="Pilih waktu rutinitas"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'am'}
          onClick={() => setActiveTab('am')}
          className={cn(
            'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer',
            activeTab === 'am'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">Pagi (AM) · {amSteps.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pm'}
          onClick={() => setActiveTab('pm')}
          className={cn(
            'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer',
            activeTab === 'pm'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">Malam (PM) · {pmSteps.length}</span>
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        {visibleSteps.length === 0 ? (
          <p className="py-3 text-center text-xs text-muted-foreground">
            Belum ada langkah terjadwal untuk waktu ini.
          </p>
        ) : (
          visibleSteps.map((step) => {
            const key = `${activeTab}-${step.order}`
            const isChecked = Boolean(checkedKeys[key])
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleStep(step.order)}
                className={cn(
                  'flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer',
                  isChecked
                    ? 'border-brand-line bg-brand-soft/45'
                    : 'border-border bg-card hover:bg-muted/40'
                )}
              >
                <span
                  className={cn('mt-0.5 shrink-0', isChecked ? 'text-primary' : 'text-muted-foreground')}
                  aria-hidden="true"
                >
                  {isChecked ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={cn(
                        'text-xs font-bold text-foreground',
                        isChecked && 'line-through opacity-75'
                      )}
                    >
                      {step.order}. {step.step}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {step.product_type}
                    </span>
                  </div>
                  {step.key_active && (
                    <span className="inline-block rounded-full border border-brand-line/70 bg-brand-soft/70 px-2 py-0.5 text-[11px] font-medium text-brand-foreground">
                      Bahan Utama: {step.key_active}
                    </span>
                  )}
                  {step.note && (
                    <p className="text-[11px] leading-relaxed text-muted-foreground">{step.note}</p>
                  )}
                </div>
              </button>
            )
          })
        )}
      </div>

      {payload.note && (
        <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted-foreground">
          {payload.note}
        </p>
      )}
    </Card>
  )
}
