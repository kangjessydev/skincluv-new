// src/components/scans/IngredientBreakdownPanel.tsx
// Dual-mode ingredient breakdown viewer (Detail list vs Quick chip summary) for IngredientScanDetailModal.

import { useState } from 'react'
import { Layers, LayoutGrid, ListFilter } from 'lucide-react'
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
  const label =
    item.is_drug_or_banned
      ? rawLabel || 'Bahaya/Ilegal'
      : rawLabel && rawLabel.toLowerCase() !== 'aman'
      ? rawLabel
      : getDefaultBadgeLabel(badge, item.is_drug_or_banned)
  return { badge, isSafeItem, isAvoidItem, label }
}

export default function IngredientBreakdownPanel({ ingredients }: IngredientBreakdownPanelProps) {
  const [breakdownView, setBreakdownView] = useState<'detail' | 'chips'>('detail')

  if (ingredients.length === 0) return null

  return (
    <div className="cluv-flex-col cluv-gap-2.5">
      <div className="cluv-flex-row cluv-items-center cluv-justify-between cluv-flex-wrap cluv-gap-2">
        <h4 className="cluv-title-card is-sm cluv-flex-row cluv-items-center cluv-gap-2 cluv-m-0 cluv-tabular-nums">
          <Layers size={14} className="cluv-text-teal cluv-flex-shrink-0" />
          <span>Komposisi Lengkap ({ingredients.length} Bahan)</span>
        </h4>
        <div className="cluv-btn-group">
          <button
            type="button"
            className={`cluv-btn is-sm ${breakdownView === 'detail' ? 'is-primary' : 'is-ghost'}`}
            onClick={() => setBreakdownView('detail')}
            title="Tampilan Detail dengan Penjelasan Lengkap"
          >
            <ListFilter size={13} />
            <span>Detail</span>
          </button>
          <button
            type="button"
            className={`cluv-btn is-sm ${breakdownView === 'chips' ? 'is-primary' : 'is-ghost'}`}
            onClick={() => setBreakdownView('chips')}
            title="Tampilan Ringkas (Tag Chips)"
          >
            <LayoutGrid size={13} />
            <span>Ringkas</span>
          </button>
        </div>
      </div>

      {breakdownView === 'detail' ? (
        <div className="cluv-inset-list cluv-max-h-96 cluv-overflow-y-auto">
          {ingredients.map((item, bIdx) => {
            const { isSafeItem, isAvoidItem, label } = resolveBadgeMeta(item)
            return (
              <div key={`${item.name}-${bIdx}`} className="cluv-inset-item">
                <div className="cluv-flex-row cluv-justify-between cluv-items-start cluv-gap-2">
                  <div className="cluv-flex-col cluv-gap-1 cluv-flex-1">
                    <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-flex-wrap">
                      <h5 className="cluv-ingredient-name cluv-m-0 cluv-report-ing-name">
                        {item.name}
                      </h5>
                      {item.is_hero_active && (
                        <span className="cluv-badge is-teal is-sm">Hero Active</span>
                      )}
                    </div>
                    {item.is_drug_or_banned && (
                      <span className="cluv-badge is-rose is-sm cluv-mt-0.5">
                        Indikasi Zat Terbatas / Obat Keras (Estimasi AI)
                      </span>
                    )}
                  </div>
                  <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-flex-shrink-0">
                    {typeof item.comedogenic_score === 'number' && item.comedogenic_score > 0 && (
                      <span
                        className={`cluv-comedo-badge cluv-tabular-nums ${
                          item.comedogenic_score <= 1
                            ? 'is-low'
                            : item.comedogenic_score <= 3
                            ? 'is-med'
                            : 'is-high'
                        }`}
                      >
                        Pori: {item.comedogenic_score}
                      </span>
                    )}
                    <span
                      className={`cluv-badge is-sm ${
                        isSafeItem ? 'is-teal' : isAvoidItem ? 'is-rose' : 'is-gold'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                </div>

                {item.function ? (
                  <p className="cluv-body cluv-text-muted cluv-report-body-text cluv-mt-1.5 cluv-m-0">
                    {item.function}
                  </p>
                ) : (
                  <p className="cluv-caption cluv-text-muted cluv-report-ing-fallback cluv-mt-1 cluv-m-0">
                    Bahan pelarut, penstabil formula, atau basis kosmetik.
                  </p>
                )}

                {item.skinType && (
                  <div className="cluv-flex-row cluv-gap-2 cluv-micro cluv-mt-1.5">
                    <b className="cluv-text-dark">Cocok untuk:</b>
                    <span className="cluv-text-muted">{item.skinType}</span>
                  </div>
                )}

                {item.interaction && (
                  <div className="cluv-flex-row cluv-gap-2 cluv-micro cluv-mt-1">
                    <b className="cluv-text-dark">Interaksi:</b>
                    <span className="cluv-text-muted">{item.interaction}</span>
                  </div>
                )}

                {item.personal?.text && (
                  <div
                    className={`cluv-alert is-compact cluv-report-personal-alert cluv-mt-2 ${
                      item.personal.ok ? 'is-success' : 'is-danger'
                    }`}
                  >
                    <span>{item.personal.text}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="cluv-summary-box cluv-max-h-72 cluv-overflow-y-auto">
          <div className="cluv-flex-row cluv-flex-wrap cluv-gap-2">
            {ingredients.map((item, bIdx) => {
              const { isSafeItem, isAvoidItem, label } = resolveBadgeMeta(item)
              return (
                <span
                  key={`${item.name}-${bIdx}`}
                  className={`cluv-chip is-active ${
                    isSafeItem ? '' : isAvoidItem ? 'is-danger' : 'is-gold'
                  }`}
                  title={`${item.name} — ${label}${item.function ? `: ${item.function}` : ''}`}
                >
                  <span className="cluv-dot" />
                  <span>{item.name}</span>
                  {typeof item.comedogenic_score === 'number' && item.comedogenic_score > 0 && (
                    <span className="cluv-badge is-gold is-sm cluv-report-comedo-chip cluv-tabular-nums">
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
