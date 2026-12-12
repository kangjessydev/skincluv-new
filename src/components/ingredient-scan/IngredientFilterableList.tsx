// src/components/ingredient-scan/IngredientFilterableList.tsx
// Stage 3 filterable breakdown viewer (Chips vs Detail Inset List) & /chatbot CTA footer.

import {
  AlertCircle,
  CheckCircle2,
  Filter,
  LayoutGrid,
  ListFilter,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui'
import type { BadgeFilter, IngredientItem } from '@/utils/ingredientScanHelpers'

export interface IngredientFilterableListProps {
  productName?: string
  counts: {
    total: number
    safe: number
    caution: number
    avoid: number
  }
  filterBadge: BadgeFilter
  onChangeFilter: (next: BadgeFilter) => void
  searchQuery: string
  onChangeSearch: (next: string) => void
  viewMode: 'chips' | 'cards'
  onChangeViewMode: (next: 'chips' | 'cards') => void
  filteredIngredients: IngredientItem[]
  onResetFlow: () => void
}

export function IngredientFilterableList({
  productName,
  counts,
  filterBadge,
  onChangeFilter,
  searchQuery,
  onChangeSearch,
  viewMode,
  onChangeViewMode,
  filteredIngredients,
  onResetFlow,
}: IngredientFilterableListProps) {
  const emptySearchState = (
    <div className="cluv-card is-compact cluv-text-center cluv-text-muted">
      Tidak ada bahan yang cocok dengan pencarian &ldquo;<strong>{searchQuery}</strong>&rdquo;.
    </div>
  )

  return (
    <div className="cluv-flex-col cluv-gap-4">
      <div className="cluv-card is-compact">
        <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-2">
          <div className="cluv-flex-row cluv-items-center cluv-gap-1 cluv-text-muted cluv-font-bold cluv-micro cluv-tabular-nums">
            <Filter size={14} />
            <span>Filter ({counts.total} Bahan):</span>
          </div>

          <div className="cluv-flex-row cluv-gap-1 cluv-flex-wrap cluv-tabular-nums">
            <button
              type="button"
              onClick={() => onChangeFilter('all')}
              className={`cluv-chip ${filterBadge === 'all' ? 'is-active' : ''}`}
            >
              Semua ({counts.total})
            </button>
            <button
              type="button"
              onClick={() => onChangeFilter('aman')}
              className={`cluv-chip ${filterBadge === 'aman' ? 'is-active' : ''}`}
            >
              Risiko Rendah ({counts.safe})
            </button>
            {counts.caution > 0 && (
              <button
                type="button"
                onClick={() => onChangeFilter('hati')}
                className={`cluv-chip ${filterBadge === 'hati' ? 'is-active' : ''}`}
              >
                Perhatian ({counts.caution})
              </button>
            )}
            {counts.avoid > 0 && (
              <button
                type="button"
                onClick={() => onChangeFilter('hindari')}
                className={`cluv-chip ${filterBadge === 'hindari' ? 'is-active' : ''}`}
              >
                Hindari ({counts.avoid})
              </button>
            )}
          </div>

          <div className="cluv-btn-group">
            <Button
              variant={viewMode === 'chips' ? 'primary' : 'ghost'}
              size="sm"
              iconLeft={<LayoutGrid size={13} />}
              onClick={() => onChangeViewMode('chips')}
              title="Tampilan Ringkas (Chips)"
            >
              Ringkas
            </Button>
            <Button
              variant={viewMode === 'cards' ? 'primary' : 'ghost'}
              size="sm"
              iconLeft={<ListFilter size={13} />}
              onClick={() => onChangeViewMode('cards')}
              title="Tampilan Detail (Kartu)"
            >
              Detail
            </Button>
          </div>
        </div>

        <div className="cluv-input-wrap has-leading-icon has-trailing-icon cluv-mt-2">
          <span className="cluv-input-icon is-leading">
            <Search size={15} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Cari bahan spesifik (misal: Niacinamide, Paraben, Alcohol)…"
            className="cluv-input"
            aria-label="Cari bahan spesifik"
          />
          {searchQuery && (
            <button
              type="button"
              className="cluv-input-icon is-trailing"
              onClick={() => onChangeSearch('')}
              aria-label="Reset pencarian"
              title="Reset pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {viewMode === 'chips' ? (
        <div className="cluv-flex-col cluv-gap-2">
          {filteredIngredients.length === 0 ? (
            emptySearchState
          ) : (
            <div className="cluv-flex-row cluv-flex-wrap cluv-gap-2">
              {filteredIngredients.map((ing, idx) => (
                <div
                  key={`${ing.name}-${idx}`}
                  className={`cluv-chip is-active ${
                    ing.badge === 'aman' ? '' : ing.badge === 'hindari' ? 'is-danger' : 'is-gold'
                  }`}
                  title={`${ing.name} — ${ing.badgeLabel}${ing.function ? `: ${ing.function}` : ''}`}
                >
                  <span className="cluv-dot" />
                  <span>{ing.name}</span>
                  {typeof ing.comedogenic_score === 'number' && ing.comedogenic_score > 0 && (
                    <span className="cluv-badge is-gold is-sm cluv-tabular-nums">
                      {ing.comedogenic_score}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="cluv-micro cluv-text-muted cluv-m-0 cluv-mt-1 cluv-tabular-nums">
            Menampilkan mode ringkas ({filteredIngredients.length} bahan). Klik tombol{' '}
            <b>Detail</b> di atas untuk membaca fungsi lengkap per bahan.
          </p>
        </div>
      ) : (
        <div className="cluv-inset-list">
          {filteredIngredients.length === 0
            ? emptySearchState
            : filteredIngredients.map((ing, idx) => (
                <div key={`${ing.name}-${idx}`} className="cluv-inset-item">
                  <div className="cluv-flex-row cluv-justify-between cluv-items-start cluv-gap-2">
                    <div className="cluv-flex-col cluv-gap-1 cluv-flex-1">
                      <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-flex-wrap">
                        <h4 className="cluv-ingredient-name cluv-m-0">{ing.name}</h4>
                        {ing.is_hero_active && (
                          <span className="cluv-badge is-teal is-sm">Hero Active</span>
                        )}
                      </div>
                      {ing.is_drug_or_banned && (
                        <span className="cluv-badge is-rose is-sm cluv-mt-0.5">
                          Indikasi Zat Terbatas / Obat Keras (Estimasi AI)
                        </span>
                      )}
                    </div>
                    <div className="cluv-flex-row cluv-items-center cluv-gap-1.5 cluv-flex-shrink-0">
                      {typeof ing.comedogenic_score === 'number' && ing.comedogenic_score > 0 && (
                        <span
                          className={`cluv-comedo-badge cluv-tabular-nums ${
                            ing.comedogenic_score <= 1
                              ? 'is-low'
                              : ing.comedogenic_score <= 3
                              ? 'is-med'
                              : 'is-high'
                          }`}
                        >
                          Pori: {ing.comedogenic_score}
                        </span>
                      )}
                      <span
                        className={`cluv-badge is-sm ${
                          ing.badge === 'aman'
                            ? 'is-teal'
                            : ing.badge === 'hindari'
                            ? 'is-rose'
                            : 'is-gold'
                        }`}
                      >
                        {ing.badgeLabel}
                      </span>
                    </div>
                  </div>

                  {ing.function ? (
                    <p className="cluv-body cluv-scan-result-note cluv-mt-2 cluv-m-0">
                      {ing.function}
                    </p>
                  ) : (
                    <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-m-0">
                      <em>Bahan pelarut atau penstabil formula.</em>
                    </p>
                  )}

                  {ing.skinType && (
                    <div className="cluv-flex-row cluv-gap-2 cluv-micro cluv-mt-1.5">
                      <b className="cluv-text-dark">Cocok untuk:</b>
                      <span className="cluv-text-muted">{ing.skinType}</span>
                    </div>
                  )}

                  {ing.interaction && (
                    <div className="cluv-flex-row cluv-gap-2 cluv-micro cluv-mt-1">
                      <b className="cluv-text-dark">Interaksi:</b>
                      <span className="cluv-text-muted">{ing.interaction}</span>
                    </div>
                  )}

                  {ing.personal?.text && (
                    <div
                      className={`cluv-alert is-compact cluv-mt-2 ${
                        ing.personal.ok ? 'is-success' : 'is-danger'
                      }`}
                    >
                      {ing.personal.ok ? (
                        <CheckCircle2 size={16} className="cluv-flex-shrink-0" />
                      ) : (
                        <AlertCircle size={16} className="cluv-flex-shrink-0" />
                      )}
                      <span>{ing.personal.text}</span>
                    </div>
                  )}
                </div>
              ))}
        </div>
      )}

      <div className="cluv-flex-row cluv-gap-3 cluv-mt-2 cluv-flex-wrap">
        <Button
          variant="outline"
          size="md"
          className="cluv-flex-1"
          iconLeft={<RotateCcw size={16} />}
          onClick={onResetFlow}
        >
          Scan Produk Lain
        </Button>
        <Button
          variant="primary"
          size="md"
          className="cluv-flex-2"
          iconLeft={<Sparkles size={16} />}
          to={`/chatbot?initialPrompt=${encodeURIComponent(
            `Halo Skinsistant! Saya baru saja mengecek produk "${productName || 'skincare'}". Apakah produk ini cocok dikombinasikan dengan kondisi kulit dan rutinitas harian saya?`
          )}`}
        >
          Diskusikan dengan Skinsistant AI
        </Button>
      </div>
    </div>
  )
}
