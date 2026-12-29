// src/components/widget/BrandWidgetProfileSelector.tsx
// Lightweight 1-tap chip selector for skin type, conditions (bumil/busui/sensitif) & home actives.

import { ArrowDown } from 'lucide-react'
import { Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  WIDGET_CONDITION_OPTIONS,
  WIDGET_HOME_ACTIVE_OPTIONS,
  WIDGET_SKIN_TYPE_OPTIONS,
  type WidgetConditionFlag,
  type WidgetSkinType,
  type WidgetVisitorSelection,
} from '@/utils/brandWidgetEngine'

interface BrandWidgetProfileSelectorProps {
  value: WidgetVisitorSelection
  onChange: (next: WidgetVisitorSelection) => void
  hasInteracted?: boolean
  onJumpToResults?: () => void
}

export function BrandWidgetProfileSelector({
  value,
  onChange,
  hasInteracted = false,
  onJumpToResults,
}: BrandWidgetProfileSelectorProps) {
  const setSkinType = (skinType: WidgetSkinType) => onChange({ ...value, skinType })

  const toggleCondition = (flag: WidgetConditionFlag) => {
    const exists = value.conditions.includes(flag)
    onChange({
      ...value,
      conditions: exists
        ? value.conditions.filter((item) => item !== flag)
        : [...value.conditions, flag],
    })
  }

  const toggleActive = (active: string) => {
    const exists = value.homeActives.includes(active)
    onChange({
      ...value,
      homeActives: exists
        ? value.homeActives.filter((item) => item !== active)
        : [...value.homeActives, active],
    })
  }

  return (
    <Card size="sm" className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          1. Tipe Kulit Kamu
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih tipe kulit">
          {WIDGET_SKIN_TYPE_OPTIONS.map((opt) => {
            const active = value.skinType === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setSkinType(opt.value)}
                className={cn(
                  'min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted/60'
                )}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          2. Kondisi Khusus (Opsional)
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih kondisi khusus">
          {WIDGET_CONDITION_OPTIONS.map((opt) => {
            const active = value.conditions.includes(opt.value)
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCondition(opt.value)}
                className={cn(
                  'min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-gold-line bg-gold-soft text-gold'
                    : 'border-border bg-card text-foreground hover:bg-muted/60'
                )}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          3. Bahan Aktif yang Dipakai di Rumah
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih bahan aktif di rumah">
          {WIDGET_HOME_ACTIVE_OPTIONS.map((activeName) => {
            const active = value.homeActives.includes(activeName)
            return (
              <button
                key={activeName}
                type="button"
                aria-pressed={active}
                onClick={() => toggleActive(activeName)}
                className={cn(
                  'min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-brand-line bg-brand-soft text-brand-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted/60'
                )}
              >
                {activeName}
              </button>
            )
          })}
        </div>
      </div>

      {hasInteracted && onJumpToResults && (
        <button
          type="button"
          onClick={onJumpToResults}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-brand-line bg-brand-soft px-3 py-2 text-xs font-bold text-brand-foreground transition-colors hover:bg-brand-line/60 sm:hidden"
        >
          <span>Rekomendasi diperbarui — Lihat hasil di bawah</span>
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </Card>
  )
}
