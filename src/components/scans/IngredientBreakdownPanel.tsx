// src/components/scans/IngredientBreakdownPanel.tsx
// Dual-mode ingredient breakdown viewer (Detail list vs Quick chip summary) for IngredientScanDetailModal.

import { useState } from 'react'
import { Layers, LayoutGrid, ListFilter } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  getDefaultBadgeLabel,
  normalizeBadgeType,
  type IngredientItem,
} from '@/utils/ingredientScanHelpers'

interface IngredientBreakdownPanelProps {
  ingredients: IngredientItem[]
}

function resolveBadgeMeta(item: IngredientItem) {
  const badge = normalizeBadgeType(item.badge, item.is_drug_or_banned)
  const isSafeItem = badge === 'aman'
  const isAvoidItem = badge === 'hindari'
  const rawLabel = item.badgeLabel?.trim()
  const label = item.is_drug_or_banned
    ? rawLabel || 'Bahaya/Ilegal'
    : rawLabel && rawLabel.toLowerCase() !== 'aman'
      ? rawLabel
      : getDefaultBadgeLabel(badge, item.is_drug_or_banned)
  return { badge, isSafeItem, isAvoidItem, label }
}

function getComedoVariant(score: number) {
  if (score <= 1) return 'success' as const
  if (score <= 3) return 'gold' as const
  return 'destructive' as const
}

export default function IngredientBreakdownPanel({ ingredients }: IngredientBreakdownPanelProps) {
  const [breakdownView, setBreakdownView] = useState<'detail' | 'chips'>('detail')

  if (ingredients.length === 0) return null

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-bold text-foreground tabular-nums">
          <Layers className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>Komposisi Lengkap ({ingredients.length} Bahan)</span>
        </h4>
        <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/60 p-1">
          <Button
            variant={breakdownView === 'detail' ? 'primary' : 'ghost'}
            size="sm"
            iconLeft={<ListFilter className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setBreakdownView('detail')}
            title="Tampilan Detail dengan Penjelasan Lengkap"
          >
            Detail
          </Button>
          <Button
            variant={breakdownView === 'chips' ? 'primary' : 'ghost'}
            size="sm"
            iconLeft={<LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setBreakdownView('chips')}
            title="Tampilan Ringkas (Tag Chips)"
          >
            Ringkas
          </Button>
        </div>
      </div>

      {breakdownView === 'detail' ? (
        <div className="max-h-96 divide-y divide-border overflow-y-auto rounded-2xl border border-border bg-card">
          {ingredients.map((item, bIdx) => {
            const { isSafeItem, isAvoidItem, label } = resolveBadgeMeta(item)
            return (
              <div key={`${item.name}-${bIdx}`} className="space-y-1.5 p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h5 className="text-sm font-bold text-foreground">{item.name}</h5>
                      {item.is_hero_active && (
                        <Badge variant="brand" size="sm">
                          Hero Active
                        </Badge>
                      )}
                    </div>
                    {item.is_drug_or_banned && (
                      <Badge variant="destructive" size="sm">
                        Indikasi Zat Terbatas / Obat Keras (Estimasi AI)
                      </Badge>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {typeof item.comedogenic_score === 'number' && item.comedogenic_score > 0 && (
                      <Badge
                        variant={getComedoVariant(item.comedogenic_score)}
                        size="sm"
                        className="tabular-nums"
                      >
                        Pori: {item.comedogenic_score}
                      </Badge>
                    )}
                    <Badge
                      variant={isSafeItem ? 'brand' : isAvoidItem ? 'destructive' : 'gold'}
                      size="sm"
                    >
                      {label}
                    </Badge>
                  </div>
                </div>

                {item.function ? (
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {item.function}
                  </p>
                ) : (
                  <p className="text-xs italic text-muted-foreground">
                    Bahan pelarut, penstabil formula, atau basis kosmetik.
                  </p>
                )}

                {item.skinType && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <b className="text-foreground">Cocok untuk:</b>
                    <span className="text-muted-foreground">{item.skinType}</span>
                  </div>
                )}

                {item.interaction && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <b className="text-foreground">Interaksi:</b>
                    <span className="text-muted-foreground">{item.interaction}</span>
                  </div>
                )}

                {item.personal?.text && (
                  <div
                    className={cn(
                      'rounded-xl border px-3 py-2 text-xs',
                      item.personal.ok
                        ? 'border-brand-line bg-brand-soft/60 text-brand-foreground'
                        : 'border-destructive/25 bg-danger-soft text-destructive'
                    )}
                  >
                    {item.personal.text}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto rounded-2xl border border-border bg-muted/35 p-3.5">
          <div className="flex flex-wrap gap-2">
            {ingredients.map((item, bIdx) => {
              const { isSafeItem, isAvoidItem, label } = resolveBadgeMeta(item)
              return (
                <span
                  key={`${item.name}-${bIdx}`}
                  title={`${item.name} — ${label}${item.function ? `: ${item.function}` : ''}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                    isSafeItem
                      ? 'border-brand-line bg-brand-soft text-brand-foreground'
                      : isAvoidItem
                        ? 'border-destructive/25 bg-danger-soft text-destructive'
                        : 'border-gold-line bg-gold-soft text-gold'
                  )}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
                  <span>{item.name}</span>
                  {typeof item.comedogenic_score === 'number' && item.comedogenic_score > 0 && (
                    <span className="rounded-full bg-card/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {item.comedogenic_score}
                    </span>
                  )}
                </span>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
